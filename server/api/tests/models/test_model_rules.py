from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from api.models import FlatShare, Invitation, User


class ModelRulesTestCase(TestCase):
    def setUp(self):
        self.flat = FlatShare.objects.create(name="Flat")
        self.user = User.objects.create_user(
            username="member",
            email="member@example.com",
            password="pass-word-1234",
            flat_share=self.flat,
        )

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


class InvitationRulesTest(ModelRulesTestCase):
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


class FlatShareRulesTest(ModelRulesTestCase):
    def test_delete_if_empty_keeps_a_flat_with_a_member(self):
        self.flat.delete_if_empty()

        self.assertTrue(FlatShare.objects.filter(pk=self.flat.pk).exists())

    def test_delete_if_empty_deletes_a_flat_without_member(self):
        empty = FlatShare.objects.create(name="Empty")

        empty.delete_if_empty()

        self.assertFalse(FlatShare.objects.filter(pk=empty.pk).exists())


class UserHasFlatTest(ModelRulesTestCase):
    def test_has_flat(self):
        self.assertIs(self.user.has_flat, True)

    def test_has_no_flat(self):
        self.user.flat_share = None

        self.assertIs(self.user.has_flat, False)
