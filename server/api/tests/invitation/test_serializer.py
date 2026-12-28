from django.test import TestCase

from api.models import Invitation
from api.serializers.invitation_serializer import InvitationSerializer
from api.tests.helpers import make_flat, make_user


class InvitationSerializerTest(TestCase):
    def setUp(self):
        self.user = make_user("testuser")
        self.flat = make_flat("Test Flat")

    def test_serializer_fields(self):
        """The serializer sends the expected fields."""
        invitation = Invitation.objects.create(
            invited_by=self.user, flat_share=self.flat, code="01234567890123456789"
        )
        serializer = InvitationSerializer(invitation)
        data = serializer.data

        self.assertEqual(data["invited_by"], self.user.username)
        self.assertEqual(data["flat_share"], self.flat.id)
        self.assertEqual(data["code"], "01234567890123456789")
        self.assertIn("created_at", data)
