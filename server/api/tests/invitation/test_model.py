import uuid
from datetime import timedelta

from django.db import IntegrityError
from django.test import TestCase
from django.utils import timezone

from api.models import Invitation
from api.tests.helpers import make_flat, make_user


class InvitationModelTest(TestCase):
    def setUp(self):
        self.user = make_user("testuser")
        self.flat = make_flat("Test Flat")

    def test_invitation_creation(self):
        """An invitation keeps the values it is created with."""
        invitation = Invitation.objects.create(
            invited_by=self.user,
            flat_share=self.flat,
            code=str(uuid.uuid4())[:20],
        )
        self.assertIsNotNone(invitation.id)
        self.assertEqual(invitation.invited_by, self.user)
        self.assertEqual(invitation.flat_share, self.flat)
        self.assertTrue(len(invitation.code) <= 20)

    def test_code_uniqueness(self):
        """Two invitations cannot have the same code."""
        code = "UNIQUE_CODE_123"
        Invitation.objects.create(invited_by=self.user, flat_share=self.flat, code=code)
        with self.assertRaises(IntegrityError):
            Invitation.objects.create(
                invited_by=self.user, flat_share=self.flat, code=code
            )

    def test_invitation_string_representation(self):
        """An invitation is written as its code."""
        invitation = Invitation.objects.create(
            invited_by=self.user, flat_share=self.flat, code="TEST_CODE"
        )
        self.assertEqual(str(invitation), "TEST_CODE")


class InvitationRulesTest(TestCase):
    def setUp(self):
        self.flat = make_flat()
        self.user = make_user("member", self.flat)

    def _invitation(self, code, age):
        invitation = Invitation.objects.create(
            invited_by=self.user, flat_share=self.flat, code=code
        )
        # created_at is auto_now_add: set the age with an update.
        Invitation.objects.filter(pk=invitation.pk).update(
            created_at=timezone.now() - age
        )
        invitation.refresh_from_db()
        return invitation

    def test_lifetime_is_seven_days(self):
        self.assertEqual(Invitation.LIFETIME, timedelta(days=7))

    def test_expires_at_is_creation_plus_lifetime(self):
        invitation = self._invitation("code", timedelta(days=1))

        self.assertEqual(
            invitation.expires_at, invitation.created_at + timedelta(days=7)
        )

    def test_is_expired(self):
        cases = [
            (timedelta(0), False),
            (timedelta(days=6, hours=23), False),
            (timedelta(days=7), True),
            (timedelta(days=8), True),
        ]
        for index, (age, expected) in enumerate(cases):
            with self.subTest(age=age):
                invitation = self._invitation(f"code-{index}", age)
                self.assertIs(invitation.is_expired, expected)

    def test_delete_expired_keeps_the_valid_ones(self):
        self._invitation("expired", timedelta(days=7, minutes=1))
        self._invitation("valid", timedelta(days=6))

        Invitation.delete_expired()

        self.assertEqual(
            list(Invitation.objects.values_list("code", flat=True)), ["valid"]
        )
