from datetime import timedelta
from unittest import mock

from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import Invitation
from api.tests.helpers import make_flat, make_user


class InvitationRulesTest(APITestCase):
    def setUp(self):
        self.flat = make_flat("Flat A")
        self.owner = make_user("owner", self.flat)
        self.create_url = reverse(
            "create-invite-list", kwargs={"flat_pk": self.flat.pk}
        )
        self.many_url = reverse(
            "create-invite-create-many", kwargs={"flat_pk": self.flat.pk}
        )
        self.accept_url = reverse("accept-invite-list")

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
        newcomer = make_user("newcomer")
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
            newcomer = make_user(name)
            self.client.force_authenticate(user=newcomer)

            response = self.client.post(
                self.accept_url, {"invitation_code": "shared"}, format="json"
            )

            self.assertEqual(response.status_code, status.HTTP_200_OK)
            newcomer.refresh_from_db()
            self.assertEqual(newcomer.flat_share, self.flat)

    def test_several_invitations_are_created_in_one_call(self):
        self.client.force_authenticate(user=self.owner)

        response = self.client.post(self.many_url, {"count": 3}, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        codes = {invitation["code"] for invitation in response.data}
        self.assertEqual(len(codes), 3)
        self.assertEqual(self.flat.invitations.filter(code__in=codes).count(), 3)
        self.assertEqual(response.data[0]["invited_by"], self.owner.username)

    def test_several_invitations_all_fail_together(self):
        self.client.force_authenticate(user=self.owner)
        self.client.raise_request_exception = False

        save, calls = Invitation.save, []

        def fail_on_the_third(invitation, **kwargs):
            calls.append(invitation)
            if len(calls) == 3:
                raise RuntimeError("the third one fails")
            save(invitation, **kwargs)

        with mock.patch.object(Invitation, "save", fail_on_the_third):
            response = self.client.post(self.many_url, {"count": 3}, format="json")

        self.assertEqual(response.status_code, 500)
        self.assertFalse(self.flat.invitations.exists())

    def test_the_number_of_invitations_is_limited(self):
        self.client.force_authenticate(user=self.owner)

        for count in (0, 11, "many", None):
            with self.subTest(count=count):
                response = self.client.post(
                    self.many_url, {"count": count}, format="json"
                )
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(self.flat.invitations.exists())

    def test_someone_of_another_flat_creates_no_invitation(self):
        self.client.force_authenticate(user=make_user("x", make_flat("Flat B")))

        response = self.client.post(self.many_url, {"count": 2}, format="json")

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(self.flat.invitations.exists())
