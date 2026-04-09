import logging
from datetime import date
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from .models import LeaveRequest

logger = logging.getLogger(__name__)


def create_leave_request(doctor_profile, start_date, end_date, reason: str) -> LeaveRequest:
    """Doctor submits a leave request."""
    if start_date < date.today():
        raise ValidationError("Leave start date cannot be in the past.")

    if end_date < start_date:
        raise ValidationError("end_date must be on or after start_date.")

    # Prevent overlapping pending/approved leaves
    overlap = LeaveRequest.objects.filter(
        doctor=doctor_profile,
        status__in=[LeaveRequest.Status.PENDING, LeaveRequest.Status.APPROVED],
        start_date__lte=end_date,
        end_date__gte=start_date,
    ).exists()

    if overlap:
        raise ValidationError("A leave request already exists for the overlapping dates.")

    leave = LeaveRequest.objects.create(
        doctor=doctor_profile,
        start_date=start_date,
        end_date=end_date,
        reason=reason,
    )
    logger.info("Leave request created: id=%s doctor=%s", leave.id, doctor_profile.id)
    return leave


def review_leave_request(
    leave: LeaveRequest, admin_user, action: str, admin_note: str = ""
) -> LeaveRequest:
    """Superadmin approves or rejects a leave request."""
    if leave.status != LeaveRequest.Status.PENDING:
        raise ValidationError("Only pending leave requests can be reviewed.")

    if action not in ("approve", "reject"):
        raise ValidationError("Action must be 'approve' or 'reject'.")

    leave.status = (
        LeaveRequest.Status.APPROVED if action == "approve" else LeaveRequest.Status.REJECTED
    )
    leave.admin_note = admin_note
    leave.reviewed_by = admin_user
    leave.reviewed_at = timezone.now()
    leave.save(update_fields=["status", "admin_note", "reviewed_by", "reviewed_at"])

    logger.info(
        "Leave request %s %sd by admin %s", leave.id, action, admin_user.id
    )
    return leave
