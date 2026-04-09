import django_filters
from .models import DoctorProfile


class DoctorFilter(django_filters.FilterSet):
    specialization = django_filters.CharFilter(lookup_expr="icontains")
    is_active = django_filters.BooleanFilter()

    class Meta:
        model = DoctorProfile
        fields = ("specialization", "is_active")
