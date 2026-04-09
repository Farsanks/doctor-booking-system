from datetime import date
from rest_framework.views import APIView
from rest_framework.generics import ListAPIView, RetrieveUpdateDestroyAPIView, CreateAPIView
from rest_framework.permissions import IsAuthenticated, AllowAny
from drf_spectacular.utils import extend_schema, OpenApiParameter
from drf_spectacular.types import OpenApiTypes

from apps.common.permissions import IsSuperAdmin, IsDoctor
from apps.common.responses import success_response, created_response
from .models import DoctorProfile
from .serializers import (
    DoctorProfileSerializer,
    DoctorProfileWriteSerializer,
    AvailabilityUpdateSerializer,
    SlotSerializer,
)
from .services import generate_slots
from .filters import DoctorFilter


# ── Admin: Doctor CRUD ────────────────────────────────────────────────────────

class AdminDoctorListCreateView(CreateAPIView, ListAPIView):
    """Superadmin: list all doctors or create a new doctor account."""

    permission_classes = (IsSuperAdmin,)
    filterset_class = DoctorFilter
    search_fields = ("user__full_name", "specialization")
    ordering_fields = ("created_at", "specialization")

    def get_queryset(self):
        return DoctorProfile.objects.select_related("user").all()

    def get_serializer_class(self):
        if self.request.method == "POST":
            return DoctorProfileWriteSerializer
        return DoctorProfileSerializer

    def list(self, request, *args, **kwargs):
        qs = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(qs)
        serializer = DoctorProfileSerializer(page or qs, many=True)
        if page is not None:
            return self.get_paginated_response(serializer.data)
        return success_response(serializer.data)

    def create(self, request, *args, **kwargs):
        serializer = DoctorProfileWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        profile = serializer.save()
        return created_response(DoctorProfileSerializer(profile).data)


class AdminDoctorDetailView(RetrieveUpdateDestroyAPIView):
    """Superadmin: retrieve, update, or soft-delete a doctor."""

    permission_classes = (IsSuperAdmin,)
    queryset = DoctorProfile.objects.select_related("user").all()

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return DoctorProfileWriteSerializer
        return DoctorProfileSerializer

    def retrieve(self, request, *args, **kwargs):
        return success_response(DoctorProfileSerializer(self.get_object()).data)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = DoctorProfileWriteSerializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        profile = serializer.save()
        return success_response(DoctorProfileSerializer(profile).data)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.is_active = False
        instance.save(update_fields=["is_active"])
        return success_response(message="Doctor deactivated.")


# ── Doctor: own availability ──────────────────────────────────────────────────

class DoctorAvailabilityView(APIView):
    """Doctor updates their own availability settings."""

    permission_classes = (IsDoctor,)

    def get(self, request):
        profile = request.user.doctor_profile
        return success_response(DoctorProfileSerializer(profile).data)

    @extend_schema(request=AvailabilityUpdateSerializer)
    def patch(self, request):
        profile = request.user.doctor_profile
        serializer = AvailabilityUpdateSerializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return success_response(DoctorProfileSerializer(profile).data)


# ── Public / Customer: list doctors & view slots ──────────────────────────────

class PublicDoctorListView(ListAPIView):
    """Anyone can list active doctors. No auth required."""

    permission_classes = (AllowAny,)
    serializer_class = DoctorProfileSerializer
    filterset_class = DoctorFilter
    search_fields = ("user__full_name", "specialization")
    ordering_fields = ("specialization",)

    def get_queryset(self):
        return DoctorProfile.objects.select_related("user").filter(is_active=True)

    def list(self, request, *args, **kwargs):
        qs = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(qs)
        serializer = self.get_serializer(page or qs, many=True)
        if page is not None:
            return self.get_paginated_response(serializer.data)
        return success_response(serializer.data)


class DoctorSlotView(APIView):
    """
    Returns dynamically generated slots for a doctor on a given date.
    No auth required — customers can browse slots before logging in.
    """

    permission_classes = (AllowAny,)

    @extend_schema(
        parameters=[
            OpenApiParameter("date", OpenApiTypes.DATE, description="Target date (YYYY-MM-DD)")
        ],
        responses={200: SlotSerializer(many=True)},
    )
    def get(self, request, pk):
        target_date_str = request.query_params.get("date")
        if not target_date_str:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({"date": "This query parameter is required."})

        try:
            target_date = date.fromisoformat(target_date_str)
        except ValueError:
            from rest_framework.exceptions import ValidationError
            raise ValidationError({"date": "Invalid date format. Use YYYY-MM-DD."})

        try:
            doctor = DoctorProfile.objects.get(pk=pk, is_active=True)
        except DoctorProfile.DoesNotExist:
            from rest_framework.exceptions import NotFound
            raise NotFound("Doctor not found.")

        slots = generate_slots(doctor, target_date)
        return success_response(SlotSerializer(slots, many=True).data)
