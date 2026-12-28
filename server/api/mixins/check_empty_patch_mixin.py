from rest_framework.exceptions import ValidationError

from api.errors import ErrorCode


class CheckEmptyPatchMixin:
    """Refuse a PATCH that changes nothing."""

    def partial_update(self, request, *args, **kwargs):
        if not request.data:
            raise ValidationError(
                "The request body is empty.", code=ErrorCode.EMPTY_BODY
            )
        return super().partial_update(request, *args, **kwargs)
