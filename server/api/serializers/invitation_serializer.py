# api/serializers/invitation_serializer.py

from rest_framework import serializers

from api.models.invitation_model import Invitation


class InvitationSerializer(serializers.ModelSerializer):
    # The username only: the email address of the inviter is never sent.
    invited_by = serializers.CharField(source="invited_by.username", read_only=True)
    # The property of the model, sent as it was before it moved there.
    expires_at = serializers.ReadOnlyField()

    class Meta:
        model = Invitation
        fields = ["invited_by", "flat_share", "code", "created_at", "expires_at"]
