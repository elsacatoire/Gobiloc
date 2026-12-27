# api/views/invitation_views.py

import secrets

from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.mixins import CreateModelMixin
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from api.errors import ErrorCode
from api.models.invitation_model import Invitation
from api.permissions import IsFlatMember
from api.serializers.invitation_serializer import InvitationSerializer
from api.throttles import AcceptInviteIPThrottle, AcceptInviteUserThrottle


class CreateInvitationViewSet(GenericViewSet, CreateModelMixin):
    serializer_class = InvitationSerializer
    permission_classes = [IsAuthenticated, IsFlatMember]

    def create(self, request, *args, **kwargs):
        Invitation.delete_expired()

        # IsFlatMember has checked that the flat of the URL is the user's flat.
        invitation = Invitation(
            invited_by=request.user, flat_share=request.user.flat_share
        )

        while True:
            code_candidate = self.generate_code()
            if not Invitation.objects.filter(code=code_candidate).exists():
                invitation.code = code_candidate
                break
        invitation.save()

        return Response(
            InvitationSerializer(invitation).data, status=status.HTTP_201_CREATED
        )

    @staticmethod
    def generate_code() -> str:
        """20 URL-safe characters from the system's secure random source."""
        return secrets.token_urlsafe(15)


class AcceptInvitationViewSet(GenericViewSet, CreateModelMixin):
    throttle_classes = [AcceptInviteIPThrottle, AcceptInviteUserThrottle]

    def create(self, request, *args, **kwargs):
        user = request.user
        if user.has_flat:
            raise ValidationError(
                "User is already in a flat.", code=ErrorCode.ALREADY_IN_FLAT
            )

        invitation_code = request.data.get("invitation_code")

        try:
            invitation = Invitation.objects.get(code=invitation_code)
        except Invitation.DoesNotExist as e:
            raise ValidationError(
                {"invitation_code": "Invalid invitation code."},
                code=ErrorCode.INVITATION_INVALID,
            ) from e

        if invitation.is_expired:
            invitation.delete()
            raise ValidationError(
                {"invitation_code": "Invitation expired."},
                code=ErrorCode.INVITATION_EXPIRED,
            )

        user.flat_share = invitation.flat_share
        user.save()

        return Response({"message": "Invitation accepted"}, status=status.HTTP_200_OK)
