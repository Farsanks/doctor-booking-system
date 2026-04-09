from rest_framework import serializers
from apps.accounts.serializers import UserSerializer
from apps.doctors.serializers import DoctorProfileSerializer
from .models import LeaveRequest


class LeaveRequestSerializer(serializers.ModelSerializer):
    doctor = DoctorProfileSerializer(read_only=True)
    reviewed_by = UserSerializer(read_only=True)

    class Meta:
        model = LeaveRequest
        fields = (
            "id", "doctor", "start_date", "end_date", "reason",
            "status", "admin_note", "reviewed_by", "reviewed_at", "created_at",
        )
        read_only_fields = ("id", "status", "admin_note", "reviewed_by", "reviewed_at", "created_at")


class CreateLeaveRequestSerializer(serializers.Serializer):
    start_date = serializers.DateField()
    end_date = serializers.DateField()
    reason = serializers.CharField(min_length=10, max_length=1000)


class ReviewLeaveRequestSerializer(serializers.Serializer):
    action = serializers.ChoiceField(choices=["approve", "reject"])
    admin_note = serializers.CharField(required=False, allow_blank=True, max_length=500)
