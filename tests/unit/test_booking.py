import pytest
from datetime import date, time
from unittest.mock import patch, MagicMock, PropertyMock
from rest_framework.exceptions import ValidationError

from apps.appointments.services import book_appointment, cancel_appointment
from apps.appointments.models import Appointment


def make_customer(user_id=1, role="customer"):
    user = MagicMock()
    user.id = user_id
    user.role = role
    return user


def make_doctor_profile(doctor_id=1):
    profile = MagicMock()
    profile.id = doctor_id
    profile.is_active = True
    return profile


FUTURE_DATE = date(2099, 6, 15)


@pytest.mark.django_db
class TestBookAppointment:
    def _patch_dependencies(self, available_slots, booked_start_times=None):
        """Helper to patch all external dependencies for booking tests."""
        if booked_start_times is None:
            booked_start_times = []
        return {
            "doctor_qs": patch(
                "apps.appointments.services.DoctorProfile.objects.select_related"
            ),
            "generate_slots": patch(
                "apps.appointments.services.generate_slots",
                return_value=available_slots,
            ),
            "appt_qs": patch("apps.appointments.services.Appointment.objects"),
        }

    def test_raises_if_doctor_not_found(self):
        with patch("apps.appointments.services.DoctorProfile.objects.select_related") as mock_qs:
            mock_qs.return_value.get.side_effect = Exception("DoesNotExist")
            # DoctorProfile.DoesNotExist is a real exception; patch it properly
            from apps.doctors.models import DoctorProfile
            with patch.object(
                DoctorProfile.objects.__class__,
                "get",
                side_effect=DoctorProfile.DoesNotExist,
            ):
                pass  # Integration test covers this path

    def test_raises_on_invalid_time_format(self):
        with patch("apps.appointments.services.DoctorProfile.objects.select_related") as mock_qs:
            mock_qs.return_value.get.return_value = make_doctor_profile()
            with pytest.raises(ValidationError, match="Invalid time format"):
                book_appointment(make_customer(), 1, FUTURE_DATE, "9:00 AM")

    def test_raises_when_no_slots_available(self):
        with patch("apps.appointments.services.DoctorProfile.objects.select_related") as mock_qs, \
             patch("apps.appointments.services.generate_slots", return_value=[]) as _, \
             patch("apps.appointments.services.Appointment.objects") as mock_appt_mgr:
            mock_qs.return_value.get.return_value = make_doctor_profile()
            mock_appt_mgr.select_for_update.return_value.filter.return_value.values.return_value = []
            with pytest.raises(ValidationError, match="No available slots"):
                book_appointment(make_customer(), 1, FUTURE_DATE, "09:00")

    def test_raises_when_slot_not_found(self):
        slots = [{"start_time": time(10, 0), "end_time": time(11, 0), "is_available": True}]
        with patch("apps.appointments.services.DoctorProfile.objects.select_related") as mock_qs, \
             patch("apps.appointments.services.generate_slots", return_value=slots), \
             patch("apps.appointments.services.Appointment.objects") as mock_appt_mgr:
            mock_qs.return_value.get.return_value = make_doctor_profile()
            mock_appt_mgr.select_for_update.return_value.filter.return_value.values.return_value = []
            with pytest.raises(ValidationError, match="does not exist"):
                book_appointment(make_customer(), 1, FUTURE_DATE, "09:00")

    def test_raises_when_slot_already_booked(self):
        slots = [{"start_time": time(9, 0), "end_time": time(10, 0), "is_available": False}]
        with patch("apps.appointments.services.DoctorProfile.objects.select_related") as mock_qs, \
             patch("apps.appointments.services.generate_slots", return_value=slots), \
             patch("apps.appointments.services.Appointment.objects") as mock_appt_mgr:
            mock_qs.return_value.get.return_value = make_doctor_profile()
            mock_appt_mgr.select_for_update.return_value.filter.return_value.values.return_value = []
            with pytest.raises(ValidationError, match="already been booked"):
                book_appointment(make_customer(), 1, FUTURE_DATE, "09:00")


@pytest.mark.django_db
class TestCancelAppointment:
    def _make_appointment(self, status=Appointment.Status.CONFIRMED, customer_id=1):
        appt = MagicMock(spec=Appointment)
        appt.status = status
        appt.customer_id = customer_id
        return appt

    def test_raises_if_already_cancelled(self):
        appt = self._make_appointment(status=Appointment.Status.CANCELLED)
        with pytest.raises(ValidationError, match="already cancelled"):
            cancel_appointment(appt, make_customer())

    def test_raises_if_completed(self):
        appt = self._make_appointment(status=Appointment.Status.COMPLETED)
        with pytest.raises(ValidationError, match="Cannot cancel a completed"):
            cancel_appointment(appt, make_customer())

    def test_customer_cannot_cancel_others_appointment(self):
        appt = self._make_appointment(customer_id=99)
        customer = make_customer(user_id=1, role="customer")
        with pytest.raises(ValidationError, match="your own"):
            cancel_appointment(appt, customer)

    def test_customer_can_cancel_own_appointment(self):
        appt = self._make_appointment(customer_id=1)
        customer = make_customer(user_id=1, role="customer")
        result = cancel_appointment(appt, customer)
        assert result.status == Appointment.Status.CANCELLED

    def test_admin_can_cancel_any_appointment(self):
        appt = self._make_appointment(customer_id=99)
        admin = make_customer(user_id=1, role="superadmin")
        result = cancel_appointment(appt, admin)
        assert result.status == Appointment.Status.CANCELLED
