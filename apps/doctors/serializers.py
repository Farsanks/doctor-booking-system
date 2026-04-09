from rest_framework import serializers
from apps.accounts.serializers import UserSerializer
from .models import DoctorProfile


class DoctorProfileSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = DoctorProfile
        fields = (
            "id", "user", "specialization", "bio",
            "working_days", "start_time", "end_time",
            "slot_duration", "max_consultations_per_day",
            "is_active", "created_at",
        )
        read_only_fields = ("id", "user", "created_at")


class DoctorProfileWriteSerializer(serializers.ModelSerializer):
    """Used by superadmin to create/update doctor profiles."""

    email = serializers.EmailField(write_only=True)
    full_name = serializers.CharField(write_only=True)
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = DoctorProfile
        fields = (
            "email", "full_name", "password",
            "specialization", "bio",
            "working_days", "start_time", "end_time",
            "slot_duration", "max_consultations_per_day",
        )

    def validate_working_days(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError("working_days must be a list of integers.")
        if not all(isinstance(d, int) and 0 <= d <= 6 for d in value):
            raise serializers.ValidationError("Each day must be an integer between 0 and 6.")
        return value

    def validate(self, attrs):
        if attrs.get("start_time") and attrs.get("end_time"):
            if attrs["start_time"] >= attrs["end_time"]:
                raise serializers.ValidationError("start_time must be before end_time.")
        return attrs

    def create(self, validated_data):
        from apps.accounts.models import User

        email = validated_data.pop("email")
        full_name = validated_data.pop("full_name")
        password = validated_data.pop("password")

        user = User.objects.create_user(
            email=email,
            full_name=full_name,
            password=password,
            role=User.Role.DOCTOR,
        )
        return DoctorProfile.objects.create(user=user, **validated_data)

    def update(self, instance, validated_data):
        # Discard user-creation fields on update
        validated_data.pop("email", None)
        validated_data.pop("full_name", None)
        validated_data.pop("password", None)
        return super().update(instance, validated_data)


class AvailabilityUpdateSerializer(serializers.ModelSerializer):
    """Doctors update their own availability settings."""

    class Meta:
        model = DoctorProfile
        fields = (
            "working_days", "start_time", "end_time",
            "slot_duration", "max_consultations_per_day",
        )

    def validate_working_days(self, value):
        if not all(isinstance(d, int) and 0 <= d <= 6 for d in value):
            raise serializers.ValidationError("Each day must be 0–6.")
        return value

    def validate(self, attrs):
        start = attrs.get("start_time", self.instance.start_time if self.instance else None)
        end = attrs.get("end_time", self.instance.end_time if self.instance else None)
        if start and end and start >= end:
            raise serializers.ValidationError("start_time must be before end_time.")
        return attrs


class SlotSerializer(serializers.Serializer):
    start_time = serializers.TimeField()
    end_time = serializers.TimeField()
    is_available = serializers.BooleanField()
