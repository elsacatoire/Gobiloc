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


class InvitationCountSerializer(serializers.Serializer):
    """How many invitations to create together: one per person, 10 at most."""

    count = serializers.IntegerField(min_value=1, max_value=10)
