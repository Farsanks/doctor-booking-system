"""
Integration tests for concurrency-safe booking.

These tests require a real PostgreSQL database to properly test
select_for_update() row locking behaviour. They are skipped in
SQLite environments.

Run with:
    pytest tests/integration/test_concurrency.py -v
"""
import threading
import pytest
from datetime import date, time

from django.test import TransactionTestCase

from apps.accounts.models import User
from apps.doctors.models import DoctorProfile
from apps.appointments.models import Appointment
from apps.appointments.services import book_appointment


@pytest.mark.skipif(
    True,  # Set to False when running against PostgreSQL
    reason="Concurrency tests require PostgreSQL with real row locking.",
)
class TestConcurrentBooking(TransactionTestCase):
    """
    Simulates two threads racing to book the same slot simultaneously.
    Only one should succeed; the other must receive a ValidationError.
    """

    def setUp(self):
        self.customer1 = User.objects.create_user(
            email="c1@test.com", password="pass1234", full_name="Customer One", role="customer"
        )
        self.customer2 = User.objects.create_user(
            email="c2@test.com", password="pass1234", full_name="Customer Two", role="customer"
        )
        doctor_user = User.objects.create_user(
            email="doc@test.com", password="pass1234", full_name="Dr. Test", role="doctor"
        )
        self.doctor = DoctorProfile.objects.create(
            user=doctor_user,
            specialization="General",
            working_days=[0, 1, 2, 3, 4, 5, 6],  # All days
            start_time=time(9, 0),
            end_time=time(17, 0),
            slot_duration=60,
            max_consultations_per_day=8,
        )
        # Use a far-future Monday to avoid date conflicts
        self.target_date = date(2099, 1, 7)

    def test_only_one_booking_succeeds_under_race(self):
        results = []
        errors = []

        def attempt_booking(customer):
            try:
                appt = book_appointment(customer, self.doctor.id, self.target_date, "09:00")
                results.append(appt)
            except Exception as e:
                errors.append(e)

        t1 = threading.Thread(target=attempt_booking, args=(self.customer1,))
        t2 = threading.Thread(target=attempt_booking, args=(self.customer2,))

        t1.start()
        t2.start()
        t1.join()
        t2.join()

        # Exactly one booking should have succeeded
        total_booked = Appointment.objects.filter(
            doctor=self.doctor,
            appointment_date=self.target_date,
            start_time=time(9, 0),
            status__in=[Appointment.Status.CONFIRMED, Appointment.Status.PENDING],
        ).count()

        self.assertEqual(total_booked, 1, "Exactly one appointment should exist after race.")
        self.assertEqual(len(results), 1, "Exactly one thread should have succeeded.")
        self.assertEqual(len(errors), 1, "Exactly one thread should have received an error.")
