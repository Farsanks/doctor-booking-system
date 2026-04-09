import logging
from datetime import datetime, timedelta
from django.db import transaction, IntegrityError
from rest_framework.exceptions import ValidationError

from apps.doctors.models import DoctorProfile
from apps.doctors.services import generate_slots
from .models import Appointment

logger = logging.getLogger(__name__)


def book_appointment(customer, doctor_id: int, appointment_date, start_time_str: str) -> Appointment:
    """
    Concurrency-safe appointment booking.

    Strategy:
    - Wrap everything in an atomic transaction.
    - Use select_for_update() to lock the doctor's appointment rows for
      the target date, preventing concurrent writes from racing through.
    - Re-validate slot availability inside the lock.
    - Rely on the DB UniqueConstraint as a final safety net.

    Raises ValidationError for any business rule violation.
    """
    try:
        doctor = DoctorProfile.objects.select_related("user").get(pk=doctor_id, is_active=True)
    except DoctorProfile.DoesNotExist:
        raise ValidationError("Doctor not found or inactive.")

    try:
        # Accept both HH:MM:SS (Django format) and HH:MM
        fmt = "%H:%M:%S" if start_time_str.count(":") == 2 else "%H:%M"
        start_time = datetime.strptime(start_time_str, fmt).time()
    except ValueError:
        raise ValidationError({"start_time": "Invalid time format. Use HH:MM or HH:MM:SS."})

    with transaction.atomic():
        # ── Lock: prevent concurrent bookings for same doctor+date ───────────
        # select_for_update acquires a row-level lock on all existing
        # appointments for this doctor on this date. Any concurrent
        # transaction trying to insert the same slot will block here.
        Appointment.objects.select_for_update().filter(
            doctor=doctor,
            appointment_date=appointment_date,
            status__in=[Appointment.Status.CONFIRMED, Appointment.Status.PENDING],
        ).values("id")  # evaluate the queryset to trigger the lock

        # ── Re-validate inside the lock ───────────────────────────────────────
        available_slots = generate_slots(doctor, appointment_date)

        if not available_slots:
            raise ValidationError("No available slots for this doctor on the selected date.")

        # Find the requested slot
        matching_slot = next(
            (s for s in available_slots if s["start_time"] == start_time),
            None,
        )

        if matching_slot is None:
            raise ValidationError("The requested time slot does not exist.")

        if not matching_slot["is_available"]:
            raise ValidationError("This slot has already been booked.")

        end_time = matching_slot["end_time"]

        # ── Overlap check (belt-and-suspenders) ──────────────────────────────
        # Catches edge cases where two slots share a boundary
        overlap_exists = Appointment.objects.filter(
            doctor=doctor,
            appointment_date=appointment_date,
            status__in=[Appointment.Status.CONFIRMED, Appointment.Status.PENDING],
            start_time__lt=end_time,
            end_time__gt=start_time,
        ).exists()

        if overlap_exists:
            raise ValidationError("This slot overlaps with an existing appointment.")

        # ── Create appointment ────────────────────────────────────────────────
        try:
            appointment = Appointment.objects.create(
                customer=customer,
                doctor=doctor,
                appointment_date=appointment_date,
                start_time=start_time,
                end_time=end_time,
                status=Appointment.Status.CONFIRMED,
            )
        except IntegrityError:
            # DB unique constraint fired — another transaction won the race
            raise ValidationError("This slot was just booked by someone else. Please choose another.")

    logger.info(
        "Appointment booked: customer=%s doctor=%s date=%s time=%s",
        customer.id, doctor.id, appointment_date, start_time,
    )
    return appointment


def cancel_appointment(appointment: Appointment, requesting_user) -> Appointment:
    """Cancel an appointment. Customers cancel their own; admins cancel any."""
    if appointment.status == Appointment.Status.CANCELLED:
        raise ValidationError("Appointment is already cancelled.")

    if appointment.status == Appointment.Status.COMPLETED:
        raise ValidationError("Cannot cancel a completed appointment.")

    if requesting_user.role == "customer" and appointment.customer_id != requesting_user.id:
        raise ValidationError("You can only cancel your own appointments.")

    appointment.status = Appointment.Status.CANCELLED
    appointment.save(update_fields=["status", "updated_at"])
    return appointment
