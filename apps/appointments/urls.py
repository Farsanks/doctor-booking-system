from django.urls import path
from .views import (
    BookAppointmentView,
    CustomerAppointmentListView,
    CancelAppointmentView,
    DoctorAppointmentListView,
    AdminAppointmentListView,
)

urlpatterns = [
    path("book/", BookAppointmentView.as_view(), name="appointment-book"),
    path("my/", CustomerAppointmentListView.as_view(), name="appointment-my-list"),
    path("<int:pk>/cancel/", CancelAppointmentView.as_view(), name="appointment-cancel"),
    path("doctor/", DoctorAppointmentListView.as_view(), name="appointment-doctor-list"),
    path("admin/", AdminAppointmentListView.as_view(), name="appointment-admin-list"),
]
