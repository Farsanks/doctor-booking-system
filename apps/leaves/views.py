from rest_framework.views import APIView
from rest_framework.generics import ListAPIView
from rest_framework.exceptions import NotFound
from drf_spectacular.utils import extend_schema

from apps.common.permissions import IsDoctor, IsSuperAdmin
from apps.common.responses import success_response, created_response
from .models import LeaveRequest
from .serializers import (
    LeaveRequestSerializer,
    CreateLeaveRequestSerializer,
    ReviewLeaveRequestSerializer,
)
from .services import create_leave_request, review_leave_request


class DoctorLeaveListCreateView(APIView):
    """Doctor: list own leaves or submit a new leave request."""

    permission_classes = (IsDoctor,)

    def get(self, request):
        leaves = (
            LeaveRequest.objects.select_related("doctor__user", "reviewed_by")
            .filter(doctor=request.user.doctor_profile)
            .order_by("-created_at")
        )
        return success_response(LeaveRequestSerializer(leaves, many=True).data)

    @extend_schema(request=CreateLeaveRequestSerializer, responses={201: LeaveRequestSerializer})
    def post(self, request):
        serializer = CreateLeaveRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        leave = create_leave_request(
            doctor_profile=request.user.doctor_profile,
            start_date=data["start_date"],
            end_date=data["end_date"],
            reason=data["reason"],
        )
        return created_response(LeaveRequestSerializer(leave).data, "Leave request submitted.")


class AdminLeaveListView(ListAPIView):
    """Superadmin: list all leave requests."""

    permission_classes = (IsSuperAdmin,)
    serializer_class = LeaveRequestSerializer
    ordering = ("-created_at",)

    def get_queryset(self):
        status_filter = self.request.query_params.get("status")
        qs = LeaveRequest.objects.select_related("doctor__user", "reviewed_by").all()
        if status_filter:
            qs = qs.filter(status=status_filter)
        return qs

    def list(self, request, *args, **kwargs):
        qs = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(qs)
        serializer = self.get_serializer(page or qs, many=True)
        if page is not None:
            return self.get_paginated_response(serializer.data)
        return success_response(serializer.data)


class AdminLeaveReviewView(APIView):
    """Superadmin: approve or reject a leave request."""

    permission_classes = (IsSuperAdmin,)

    @extend_schema(request=ReviewLeaveRequestSerializer, responses={200: LeaveRequestSerializer})
    def post(self, request, pk):
        try:
            leave = LeaveRequest.objects.select_related("doctor__user").get(pk=pk)
        except LeaveRequest.DoesNotExist:
            raise NotFound("Leave request not found.")

        serializer = ReviewLeaveRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        updated = review_leave_request(
            leave=leave,
            admin_user=request.user,
            action=data["action"],
            admin_note=data.get("admin_note", ""),
        )
        return success_response(
            LeaveRequestSerializer(updated).data,
            f"Leave request {data['action']}d.",
        )
