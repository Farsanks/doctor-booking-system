from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status
import logging

logger = logging.getLogger(__name__)


def custom_exception_handler(exc, context):
    """
    Wraps DRF's default exception handler to return a consistent
    { success, message, errors } envelope across all error responses.
    """
    response = exception_handler(exc, context)

    if response is not None:
        errors = response.data
        # Flatten single-key non-field errors for cleaner messages
        message = "An error occurred."
        if isinstance(errors, dict):
            non_field = errors.get("non_field_errors") or errors.get("detail")
            if non_field:
                message = non_field[0] if isinstance(non_field, list) else str(non_field)
        elif isinstance(errors, list):
            message = errors[0] if errors else message

        response.data = {
            "success": False,
            "message": message,
            "errors": errors,
        }
    else:
        # Unhandled server errors
        logger.exception("Unhandled exception: %s", exc)
        response = Response(
            {"success": False, "message": "Internal server error.", "errors": None},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    return response
