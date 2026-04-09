from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator
from apps.accounts.models import User


class DoctorProfile(models.Model):
    """
    One-to-one extension of User for doctor-specific data.
    Availability rules live here — slots are generated dynamically, never stored.
    """

    DAYS_OF_WEEK = [
        (0, "Monday"),
        (1, "Tuesday"),
        (2, "Wednesday"),
        (3, "Thursday"),
        (4, "Friday"),
        (5, "Saturday"),
        (6, "Sunday"),
    ]

    user = models.OneToOneField(
        User, on_delete=models.CASCADE, related_name="doctor_profile"
    )
    specialization = models.CharField(max_length=100)
    bio = models.TextField(blank=True)

    # Availability configuration
    working_days = models.JSONField(
        default=list,
        help_text="List of weekday integers (0=Mon … 6=Sun). E.g. [0,1,2,3,4]",
    )
    start_time = models.TimeField(help_text="Daily consultation start time (UTC)")
    end_time = models.TimeField(help_text="Daily consultation end time (UTC)")
    slot_duration = models.PositiveIntegerField(
        default=30,
        validators=[MinValueValidator(5), MaxValueValidator(240)],
        help_text="Duration of each slot in minutes",
    )
    max_consultations_per_day = models.PositiveIntegerField(
        default=20,
        validators=[MinValueValidator(1), MaxValueValidator(100)],
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "doctor_profiles"
        indexes = [
            models.Index(fields=["is_active"]),
            models.Index(fields=["specialization"]),
        ]

    def __str__(self):
        return f"Dr. {self.user.full_name} — {self.specialization}"
