from rest_framework.exceptions import ValidationError
from rest_framework.mixins import CreateModelMixin
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet, ViewSet

from api.errors import ErrorCode
from api.models import Invitation
from api.permissions import IsFlatMember
from api.serializers.invitation_serializer import InvitationSerializer
from api.throttles import AcceptInviteIPThrottle, AcceptInviteUserThrottle


class CreateInvitationViewSet(CreateModelMixin, GenericViewSet):
    serializer_class = InvitationSerializer
    permission_classes = [IsAuthenticated, IsFlatMember]

    def perform_create(self, serializer):
        Invitation.delete_expired()
        # IsFlatMember has checked that the flat of the URL is the user's flat.
        user = self.request.user
        serializer.save(invited_by=user, flat_share=user.flat_share)


class AcceptInvitationViewSet(ViewSet):
    throttle_classes = [AcceptInviteIPThrottle, AcceptInviteUserThrottle]

    def create(self, request, *args, **kwargs):
        user = request.user
        if user.has_flat:
            raise ValidationError(
                "User is already in a flat.", code=ErrorCode.ALREADY_IN_FLAT
            )

        try:
            invitation = Invitation.objects.get(
                code=request.data.get("invitation_code")
            )
        except Invitation.DoesNotExist as error:
            raise ValidationError(
                {"invitation_code": "Invalid invitation code."},
                code=ErrorCode.INVITATION_INVALID,
            ) from error

        if invitation.is_expired:
            invitation.delete()
            raise ValidationError(
                {"invitation_code": "Invitation expired."},
                code=ErrorCode.INVITATION_EXPIRED,
            )

        user.flat_share = invitation.flat_share
        user.save(update_fields=["flat_share"])
        return Response({"message": "Invitation accepted"})
