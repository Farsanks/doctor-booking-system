from django.db import models
from apps.accounts.models import User
from apps.doctors.models import DoctorProfile


class Appointment(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        CONFIRMED = "confirmed", "Confirmed"
        CANCELLED = "cancelled", "Cancelled"
        COMPLETED = "completed", "Completed"

    customer = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="appointments",
        limit_choices_to={"role": "customer"},
    )
    doctor = models.ForeignKey(
        DoctorProfile,
        on_delete=models.CASCADE,
        related_name="appointments",
    )
    appointment_date = models.DateField(db_index=True)
    start_time = models.TimeField()
    end_time = models.TimeField()
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.CONFIRMED
    )
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "appointments"
        # Composite unique constraint prevents double-booking at DB level
        # (last line of defence after application-level select_for_update lock)
        constraints = [
            models.UniqueConstraint(
                fields=["doctor", "appointment_date", "start_time"],
                condition=models.Q(status__in=["confirmed", "pending"]),
                name="unique_active_appointment_slot",
            )
        ]
        indexes = [
            models.Index(fields=["doctor", "appointment_date"]),
            models.Index(fields=["customer", "appointment_date"]),
            models.Index(fields=["status"]),
        ]

    def __str__(self):
        return (
            f"{self.customer.full_name} → Dr.{self.doctor.user.full_name} "
            f"on {self.appointment_date} at {self.start_time}"
        )
