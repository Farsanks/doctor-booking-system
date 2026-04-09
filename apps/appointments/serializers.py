from rest_framework import serializers
from apps.accounts.serializers import UserSerializer
from apps.doctors.serializers import DoctorProfileSerializer
from .models import Appointment


class AppointmentSerializer(serializers.ModelSerializer):
    customer = UserSerializer(read_only=True)
    doctor = DoctorProfileSerializer(read_only=True)

    class Meta:
        model = Appointment
        fields = (
            "id", "customer", "doctor",
            "appointment_date", "start_time", "end_time",
            "status", "notes", "created_at",
        )
        read_only_fields = fields


class BookAppointmentSerializer(serializers.Serializer):
    doctor_id = serializers.IntegerField()
    appointment_date = serializers.DateField()
    # Accept both "HH:MM" and "HH:MM:SS" — Django returns seconds, frontend may send either
    start_time = serializers.TimeField(format="%H:%M:%S", input_formats=["%H:%M:%S", "%H:%M"])
    notes = serializers.CharField(required=False, allow_blank=True, max_length=500)

    def validate_appointment_date(self, value):
        from datetime import date
        if value < date.today():
            raise serializers.ValidationError("Cannot book an appointment in the past.")
        return value
