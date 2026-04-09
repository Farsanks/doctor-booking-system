import pytest
from datetime import date, time
from unittest.mock import patch, MagicMock

from apps.doctors.services import generate_slots


def make_doctor_profile(
    working_days=None,
    start_time=time(9, 0),
    end_time=time(17, 0),
    slot_duration=60,
    max_consultations_per_day=8,
    doctor_id=1,
):
    """Factory for a mock DoctorProfile."""
    profile = MagicMock()
    profile.id = doctor_id
    profile.working_days = working_days if working_days is not None else [0, 1, 2, 3, 4]
    profile.start_time = start_time
    profile.end_time = end_time
    profile.slot_duration = slot_duration
    profile.max_consultations_per_day = max_consultations_per_day
    return profile


# Monday = weekday 0
MONDAY = date(2025, 1, 6)
SATURDAY = date(2025, 1, 11)


@pytest.mark.django_db
class TestGenerateSlots:
    def test_returns_empty_on_non_working_day(self):
        doctor = make_doctor_profile(working_days=[0, 1, 2, 3, 4])  # Mon–Fri only
        with patch("apps.doctors.services.LeaveRequest") as mock_leave, \
             patch("apps.doctors.services.Appointment") as mock_appt:
            mock_leave.objects.filter.return_value.exists.return_value = False
            mock_appt.objects.filter.return_value.values_list.return_value = []
            slots = generate_slots(doctor, SATURDAY)
        assert slots == []

    def test_returns_empty_on_approved_leave(self):
        doctor = make_doctor_profile()
        with patch("apps.doctors.services.LeaveRequest") as mock_leave, \
             patch("apps.doctors.services.Appointment") as mock_appt:
            mock_leave.objects.filter.return_value.exists.return_value = True
            mock_appt.objects.filter.return_value.values_list.return_value = []
            slots = generate_slots(doctor, MONDAY)
        assert slots == []

    def test_generates_correct_slot_count(self):
        # 9:00–17:00 with 60-min slots = 8 slots
        doctor = make_doctor_profile(
            start_time=time(9, 0), end_time=time(17, 0),
            slot_duration=60, max_consultations_per_day=20,
        )
        with patch("apps.doctors.services.LeaveRequest") as mock_leave, \
             patch("apps.doctors.services.Appointment") as mock_appt:
            mock_leave.objects.filter.return_value.exists.return_value = False
            mock_appt.objects.filter.return_value.values_list.return_value = []
            slots = generate_slots(doctor, MONDAY)
        assert len(slots) == 8

    def test_respects_max_consultations_cap(self):
        # 9:00–17:00 with 30-min slots = 16 raw slots, capped at 5
        doctor = make_doctor_profile(
            start_time=time(9, 0), end_time=time(17, 0),
            slot_duration=30, max_consultations_per_day=5,
        )
        with patch("apps.doctors.services.LeaveRequest") as mock_leave, \
             patch("apps.doctors.services.Appointment") as mock_appt:
            mock_leave.objects.filter.return_value.exists.return_value = False
            mock_appt.objects.filter.return_value.values_list.return_value = []
            slots = generate_slots(doctor, MONDAY)
        assert len(slots) == 5

    def test_booked_slot_marked_unavailable(self):
        doctor = make_doctor_profile(
            start_time=time(9, 0), end_time=time(11, 0),
            slot_duration=60, max_consultations_per_day=10,
        )
        with patch("apps.doctors.services.LeaveRequest") as mock_leave, \
             patch("apps.doctors.services.Appointment") as mock_appt:
            mock_leave.objects.filter.return_value.exists.return_value = False
            # 9:00 is already booked
            mock_appt.objects.filter.return_value.values_list.return_value = [time(9, 0)]
            slots = generate_slots(doctor, MONDAY)

        assert len(slots) == 2
        assert slots[0]["start_time"] == time(9, 0)
        assert slots[0]["is_available"] is False
        assert slots[1]["start_time"] == time(10, 0)
        assert slots[1]["is_available"] is True

    def test_slot_times_are_contiguous(self):
        doctor = make_doctor_profile(
            start_time=time(8, 0), end_time=time(10, 0),
            slot_duration=30, max_consultations_per_day=10,
        )
        with patch("apps.doctors.services.LeaveRequest") as mock_leave, \
             patch("apps.doctors.services.Appointment") as mock_appt:
            mock_leave.objects.filter.return_value.exists.return_value = False
            mock_appt.objects.filter.return_value.values_list.return_value = []
            slots = generate_slots(doctor, MONDAY)

        # 8:00, 8:30, 9:00, 9:30 → 4 slots
        assert len(slots) == 4
        assert slots[0]["start_time"] == time(8, 0)
        assert slots[0]["end_time"] == time(8, 30)
        assert slots[3]["start_time"] == time(9, 30)
        assert slots[3]["end_time"] == time(10, 0)

    def test_partial_slot_at_end_is_excluded(self):
        # 9:00–10:00 with 40-min slots: only one full slot fits (9:00–9:40)
        doctor = make_doctor_profile(
            start_time=time(9, 0), end_time=time(10, 0),
            slot_duration=40, max_consultations_per_day=10,
        )
        with patch("apps.doctors.services.LeaveRequest") as mock_leave, \
             patch("apps.doctors.services.Appointment") as mock_appt:
            mock_leave.objects.filter.return_value.exists.return_value = False
            mock_appt.objects.filter.return_value.values_list.return_value = []
            slots = generate_slots(doctor, MONDAY)
        assert len(slots) == 1
        assert slots[0]["start_time"] == time(9, 0)
        assert slots[0]["end_time"] == time(9, 40)
