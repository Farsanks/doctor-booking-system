from rest_framework.views import APIView
from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated
from drf_spectacular.utils import extend_schema

from apps.common.permissions import IsCustomer, IsSuperAdmin
from apps.common.responses import success_response, created_response
from .models import Appointment
from .serializers import AppointmentSerializer, BookAppointmentSerializer
from .services import book_appointment, cancel_appointment


class BookAppointmentView(APIView):
    """Customer books an appointment."""

    permission_classes = (IsCustomer,)

    @extend_schema(request=BookAppointmentSerializer, responses={201: AppointmentSerializer})
    def post(self, request):
        serializer = BookAppointmentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        appointment = book_appointment(
            customer=request.user,
            doctor_id=data["doctor_id"],
            appointment_date=data["appointment_date"],
            # Pass full HH:MM:SS so it matches Django's time field format
            start_time_str=data["start_time"].strftime("%H:%M:%S"),
        )
        if data.get("notes"):
            appointment.notes = data["notes"]
            appointment.save(update_fields=["notes"])

        return created_response(
            AppointmentSerializer(appointment).data,
            "Appointment booked successfully.",
        )


class CustomerAppointmentListView(ListAPIView):
    """Customer views their own appointments."""

    permission_classes = (IsCustomer,)
    serializer_class = AppointmentSerializer
    ordering_fields = ("appointment_date", "created_at")
    ordering = ("-appointment_date",)

    def get_queryset(self):
        return (
            Appointment.objects.select_related("doctor__user", "customer")
            .filter(customer=self.request.user)
        )

    def list(self, request, *args, **kwargs):
        qs = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(qs)
        serializer = self.get_serializer(page or qs, many=True)
        if page is not None:
            return self.get_paginated_response(serializer.data)
        return success_response(serializer.data)


class CancelAppointmentView(APIView):
    """Customer or admin cancels an appointment."""

    permission_classes = (IsAuthenticated,)

    def post(self, request, pk):
        try:
            appointment = Appointment.objects.get(pk=pk)
        except Appointment.DoesNotExist:
            from rest_framework.exceptions import NotFound
            raise NotFound("Appointment not found.")

        updated = cancel_appointment(appointment, request.user)
        return success_response(
            AppointmentSerializer(updated).data,
            "Appointment cancelled.",
        )


class DoctorAppointmentListView(ListAPIView):
    """Doctor views their own appointments."""

    permission_classes = (IsAuthenticated,)
    serializer_class = AppointmentSerializer
    ordering = ("-appointment_date",)

    def get_queryset(self):
        from apps.doctors.models import DoctorProfile
        profile = DoctorProfile.objects.get(user=self.request.user)
        return (
            Appointment.objects.select_related("customer", "doctor__user")
            .filter(doctor=profile)
        )

    def list(self, request, *args, **kwargs):
        qs = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(qs)
        serializer = self.get_serializer(page or qs, many=True)
        if page is not None:
            return self.get_paginated_response(serializer.data)
        return success_response(serializer.data)


class AdminAppointmentListView(ListAPIView):
    """Superadmin views all appointments."""

    permission_classes = (IsSuperAdmin,)
    serializer_class = AppointmentSerializer
    ordering = ("-appointment_date",)

    def get_queryset(self):
        return Appointment.objects.select_related("customer", "doctor__user").all()

    def list(self, request, *args, **kwargs):
        qs = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(qs)
        serializer = self.get_serializer(page or qs, many=True)
        if page is not None:
            return self.get_paginated_response(serializer.data)
        return success_response(serializer.data)
