from django.urls import path
from .views import (
    AdminDoctorListCreateView,
    AdminDoctorDetailView,
    DoctorAvailabilityView,
    PublicDoctorListView,
    DoctorSlotView,
)

urlpatterns = [
    # Superadmin
    path("admin/", AdminDoctorListCreateView.as_view(), name="admin-doctor-list-create"),
    path("admin/<int:pk>/", AdminDoctorDetailView.as_view(), name="admin-doctor-detail"),

    # Doctor self-service
    path("availability/", DoctorAvailabilityView.as_view(), name="doctor-availability"),

    # Public (authenticated)
    path("", PublicDoctorListView.as_view(), name="doctor-list"),
    path("<int:pk>/slots/", DoctorSlotView.as_view(), name="doctor-slots"),
]
