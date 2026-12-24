from datetime import timedelta

from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import FlatShare, Invitation, User


class InvitationRulesTest(APITestCase):
    def setUp(self):
        self.flat = FlatShare.objects.create(name="Flat A")
        self.owner = self._user("owner", self.flat)
        self.create_url = reverse(
            "create-invite-list", kwargs={"flat_pk": self.flat.pk}
        )
        self.accept_url = reverse("accept-invite-list")

    def _user(self, name, flat=None):
        user = User.objects.create_user(
            username=name, email=f"{name}@test.com", password="password"
        )
        user.flat_share = flat
        user.save()
        return user

    def _invitation(self, code, age):
        invitation = Invitation.objects.create(
            invited_by=self.owner, flat_share=self.flat, code=code
        )
        # created_at is set on creation: move it back afterwards.
        Invitation.objects.filter(pk=invitation.pk).update(
            created_at=timezone.now() - age
        )
        return invitation

    def test_codes_are_long_random_and_different(self):
        self.client.force_authenticate(user=self.owner)

        codes = {
            self.client.post(self.create_url, {}, format="json").data["code"]
            for _ in range(5)
        }

        self.assertEqual(len(codes), 5)
        self.assertTrue(all(len(code) == 20 for code in codes))

    def test_creation_gives_the_expiry_date(self):
        self.client.force_authenticate(user=self.owner)

        response = self.client.post(self.create_url, {}, format="json")

        invitation = Invitation.objects.get(code=response.data["code"])
        self.assertEqual(
            response.data["expires_at"], invitation.created_at + timedelta(days=7)
        )

    def test_creating_an_invitation_deletes_the_expired_ones(self):
        self._invitation("expired", timedelta(days=8))
        self._invitation("still-valid", timedelta(days=6))
        self.client.force_authenticate(user=self.owner)

        self.client.post(self.create_url, {}, format="json")

        self.assertFalse(Invitation.objects.filter(code="expired").exists())
        self.assertTrue(Invitation.objects.filter(code="still-valid").exists())

    def test_an_expired_invitation_is_refused_and_deleted(self):
        self._invitation("expired", timedelta(days=7, minutes=1))
        newcomer = self._user("newcomer")
        self.client.force_authenticate(user=newcomer)

        response = self.client.post(
            self.accept_url, {"invitation_code": "expired"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(Invitation.objects.filter(code="expired").exists())
        newcomer.refresh_from_db()
        self.assertIsNone(newcomer.flat_share)

    def test_a_valid_invitation_can_be_used_by_several_people(self):
        self._invitation("shared", timedelta(days=1))

        for name in ("first", "second"):
            newcomer = self._user(name)
            self.client.force_authenticate(user=newcomer)

            response = self.client.post(
                self.accept_url, {"invitation_code": "shared"}, format="json"
            )

            self.assertEqual(response.status_code, status.HTTP_200_OK)
            newcomer.refresh_from_db()
            self.assertEqual(newcomer.flat_share, self.flat)
