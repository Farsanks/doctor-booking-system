from django.urls import path
from .views import DoctorLeaveListCreateView, AdminLeaveListView, AdminLeaveReviewView

urlpatterns = [
    path("", DoctorLeaveListCreateView.as_view(), name="leave-list-create"),
    path("admin/", AdminLeaveListView.as_view(), name="leave-admin-list"),
    path("admin/<int:pk>/review/", AdminLeaveReviewView.as_view(), name="leave-admin-review"),
]
