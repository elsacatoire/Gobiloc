from rest_framework import serializers

from api.models import Invitation


class InvitationSerializer(serializers.ModelSerializer):
    # The username only: the email address of the inviter is never sent.
    invited_by = serializers.CharField(source="invited_by.username", read_only=True)
    expires_at = serializers.ReadOnlyField()

    class Meta:
        model = Invitation
        fields = ["invited_by", "flat_share", "code", "created_at", "expires_at"]
        read_only_fields = ["flat_share", "code"]
