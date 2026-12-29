from datetime import timedelta

from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient, APITestCase

from api.models import Invitation
from api.tests.helpers import field_codes, make_flat, make_user


class AcceptInvitationIntegrationTest(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.flat = make_flat("Owner Flat")
        cls.owner = make_user("owner", cls.flat)

        cls.invitation = Invitation.objects.create(
            invited_by=cls.owner,
            flat_share=cls.flat,
            code="INVITE_123",
            created_at=timezone.now(),
        )
        # Endpoint accept-invite
        cls.accept_invite_url = reverse("accept-invite-list")

    def setUp(self):
        self.client = APIClient()

    def test_accept_invitation_success(self):
        """A user without a flat joins one with a valid code."""
        user_no_flat = make_user("guest")
        self.client.force_authenticate(user=user_no_flat)
        data = {"invitation_code": "INVITE_123"}
        response = self.client.post(self.accept_invite_url, data, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # The flat, with its new member: the client has nothing more to ask.
        self.assertEqual(response.data["id"], self.flat.pk)
        self.assertEqual(response.data["name"], "Owner Flat")
        self.assertCountEqual(
            [user["username"] for user in response.data["users"]], ["owner", "guest"]
        )
        user_no_flat.refresh_from_db()
        self.assertEqual(user_no_flat.flat_share, self.flat)

    def test_accept_invitation_already_in_flat(self):
        """A member of a flat cannot join another one."""
        self.client.force_authenticate(user=self.owner)
        data = {"invitation_code": "INVITE_123"}
        response = self.client.post(self.accept_invite_url, data, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(field_codes(response), [(None, "already_in_flat")])

    def test_invalid_invitation_code(self):
        """An unknown code is refused."""
        user_no_flat = make_user("anotherUser")
        self.client.force_authenticate(user=user_no_flat)
        data = {"invitation_code": "WRONG_CODE"}
        response = self.client.post(self.accept_invite_url, data, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            field_codes(response), [("invitation_code", "invitation_invalid")]
        )

    def test_expired_invitation(self):
        """An invitation older than 7 days is refused."""
        self.invitation.created_at = timezone.now() - timedelta(days=8)
        self.invitation.save()

        user_no_flat = make_user("anotherUser2")
        self.client.force_authenticate(user=user_no_flat)
        data = {"invitation_code": "INVITE_123"}
        response = self.client.post(self.accept_invite_url, data, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            field_codes(response), [("invitation_code", "invitation_expired")]
        )
        self.assertFalse(Invitation.objects.filter(code="INVITE_123").exists())
