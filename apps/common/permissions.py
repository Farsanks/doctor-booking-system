from rest_framework.permissions import BasePermission


class IsSuperAdmin(BasePermission):
    """Grants access only to users with the superadmin role."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == "superadmin"
        )


class IsDoctor(BasePermission):
    """Grants access only to users with the doctor role."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == "doctor"
        )


class IsCustomer(BasePermission):
    """Grants access only to users with the customer role."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == "customer"
        )


class IsSuperAdminOrReadOnly(BasePermission):
    """Superadmin can write; authenticated users can read."""

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.method in ("GET", "HEAD", "OPTIONS"):
            return True
        return request.user.role == "superadmin"
