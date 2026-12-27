# api/views/profile_suggestion_view.py

from rest_framework.exceptions import Throttled
from rest_framework.mixins import CreateModelMixin
from rest_framework.viewsets import GenericViewSet

from api.errors import ErrorCode
from api.serializers.profile_suggestion_serializer import ProfileSuggestionSerializer
from api.throttles import ProfileSuggestionUserThrottle


class ProfileSuggestionViewSet(CreateModelMixin, GenericViewSet):
    """Send a suggestion for a list of the profile. Create only.

    The suggestion is saved without its author and waits in the admin; there is
    no route to list, read, change or delete one.
    """

    serializer_class = ProfileSuggestionSerializer
    throttle_classes = [ProfileSuggestionUserThrottle]

    def throttled(self, request, wait):
        # Its own code: the client says "enough for today", not "too many attempts".
        raise Throttled(
            wait,
            detail="Too many suggestions sent.",
            code=ErrorCode.SUGGESTION_LIMIT_REACHED,
        )
