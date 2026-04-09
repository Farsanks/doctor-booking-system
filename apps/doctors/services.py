import logging
from datetime import datetime, timedelta, date as date_type
from typing import List

from apps.appointments.models import Appointment
from apps.leaves.models import LeaveRequest

logger = logging.getLogger(__name__)


def generate_slots(doctor_profile, target_date: date_type) -> List[dict]:
    """
    Core slot generation engine.

    Rules applied in order:
    1. Target date must be a configured working day.
    2. Doctor must not have an approved leave covering that date.
    3. Generate all time slots between start_time and end_time.
    4. Cap at max_consultations_per_day.
    5. Remove already-booked slots.

    Returns a list of { start_time, end_time, is_available } dicts.
    Slots are never persisted — always computed on demand.
    """
    # ── 1. Working day check ──────────────────────────────────────────────────
    weekday = target_date.weekday()  # 0=Mon … 6=Sun
    if weekday not in (doctor_profile.working_days or []):
        logger.debug(
            "Doctor %s does not work on weekday %s", doctor_profile.id, weekday
        )
        return []

    # ── 2. Approved leave check ───────────────────────────────────────────────
    on_leave = LeaveRequest.objects.filter(
        doctor=doctor_profile,
        status=LeaveRequest.Status.APPROVED,
        start_date__lte=target_date,
        end_date__gte=target_date,
    ).exists()

    if on_leave:
        logger.debug("Doctor %s is on approved leave on %s", doctor_profile.id, target_date)
        return []

    # ── 3. Generate raw time slots ────────────────────────────────────────────
    slot_minutes = doctor_profile.slot_duration
    current = datetime.combine(target_date, doctor_profile.start_time)
    end = datetime.combine(target_date, doctor_profile.end_time)
    delta = timedelta(minutes=slot_minutes)

    raw_slots: List[dict] = []
    while current + delta <= end:
        raw_slots.append(
            {
                "start_time": current.time(),
                "end_time": (current + delta).time(),
            }
        )
        current += delta

    # ── 4. Cap by max consultations ───────────────────────────────────────────
    raw_slots = raw_slots[: doctor_profile.max_consultations_per_day]

    # ── 5. Exclude booked slots ───────────────────────────────────────────────
    booked_slots = set(
        Appointment.objects.filter(
            doctor=doctor_profile,
            appointment_date=target_date,
            status__in=[Appointment.Status.CONFIRMED, Appointment.Status.PENDING],
        ).values_list("start_time", flat=True)
    )

    result = []
    for slot in raw_slots:
        result.append(
            {
                **slot,
                "is_available": slot["start_time"] not in booked_slots,
            }
        )

    return result
