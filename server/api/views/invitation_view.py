from django.db import transaction
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.mixins import CreateModelMixin
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet, ViewSet

from api.errors import ErrorCode
from api.models import Invitation
from api.permissions import IsFlatMember
from api.serializers.flat_share_serializer import FlatSerializer
from api.serializers.invitation_serializer import (
    InvitationCountSerializer,
    InvitationSerializer,
)
from api.throttles import AcceptInviteIPThrottle, AcceptInviteUserThrottle


class CreateInvitationViewSet(CreateModelMixin, GenericViewSet):
    serializer_class = InvitationSerializer
    permission_classes = [IsAuthenticated, IsFlatMember]

    def perform_create(self, serializer):
        Invitation.delete_expired()
        # IsFlatMember has checked that the flat of the URL is the user's flat.
        user = self.request.user
        serializer.save(invited_by=user, flat_share=user.flat_share)

    @action(detail=False, methods=["post"], url_path="many")
    def create_many(self, request, **kwargs):
        """Create several invitations at once: all of them, or none."""
        serializer = InvitationCountSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        Invitation.delete_expired()
        with transaction.atomic():
            invitations = [
                Invitation.objects.create(
                    invited_by=request.user, flat_share=request.user.flat_share
                )
                for _ in range(serializer.validated_data["count"])
            ]
        return Response(
            self.get_serializer(invitations, many=True).data,
            status=status.HTTP_201_CREATED,
        )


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
        return Response(FlatSerializer(invitation.flat_share).data)
