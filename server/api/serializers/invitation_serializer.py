# api/serializers/invitation_serializer.py

from rest_framework import serializers

from api.models.invitation_model import Invitation


class InvitationSerializer(serializers.ModelSerializer):
    # The username only: the email address of the inviter is never sent.
    invited_by = serializers.CharField(source="invited_by.username", read_only=True)
    expires_at = serializers.SerializerMethodField()

    class Meta:
        model = Invitation
        fields = ["invited_by", "flat_share", "code", "created_at", "expires_at"]

    def get_expires_at(self, invitation):
        # Imported here: the view module imports this serializer.
        from api.views.invitation_view import INVITATION_LIFETIME

        return invitation.created_at + INVITATION_LIFETIME
