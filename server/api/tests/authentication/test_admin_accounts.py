from django.test import TestCase
from django.urls import reverse
from rest_framework import status

from api.models import User

PASSWORD = "a-Long-enough-passphrase-42"
NEW_PASSWORD = "another-Long-passphrase-43"


class AdminAccountsTest(TestCase):
    """The accounts in the Django admin: no password is ever stored as typed."""

    def setUp(self):
        self.user = User.objects.create_user(
            username="carol", email="carol@test.com", password=PASSWORD
        )
        self.client.force_login(
            User.objects.create_superuser(
                username="admin", email="admin@test.com", password=PASSWORD
            )
        )

    def _log_in(self, email, password):
        return self.client.post(
            reverse("token_obtain_pair"), {"email": email, "password": password}
        )

    def test_a_password_set_in_the_admin_is_hashed_and_lets_the_person_in(self):
        response = self.client.post(
            reverse("admin:auth_user_password_change", args=[self.user.pk]),
            {"password1": NEW_PASSWORD, "password2": NEW_PASSWORD},
        )

        self.assertEqual(response.status_code, status.HTTP_302_FOUND)
        self.user.refresh_from_db()
        self.assertNotIn(NEW_PASSWORD, self.user.password)
        self.assertEqual(
            self._log_in("carol@test.com", NEW_PASSWORD).status_code,
            status.HTTP_200_OK,
        )

    def test_the_page_of_an_account_cannot_write_the_password(self):
        before = self.user.password
        response = self.client.post(
            reverse("admin:api_user_change", args=[self.user.pk]),
            {
                "email": "carol@test.com",
                "username": "caroline",
                "password": NEW_PASSWORD,
                "is_active": "on",
                "date_joined_0": "2026-12-31",
                "date_joined_1": "10:00:00",
            },
        )

        self.assertEqual(response.status_code, status.HTTP_302_FOUND)
        self.user.refresh_from_db()
        self.assertEqual(self.user.username, "caroline")
        self.assertEqual(self.user.password, before)

    def test_an_account_added_in_the_admin_can_log_in(self):
        response = self.client.post(
            reverse("admin:api_user_add"),
            {
                "email": "dave@test.com",
                "username": "dave",
                "password1": PASSWORD,
                "password2": PASSWORD,
            },
        )

        self.assertEqual(response.status_code, status.HTTP_302_FOUND)
        self.assertEqual(
            self._log_in("dave@test.com", PASSWORD).status_code, status.HTTP_200_OK
        )

    def test_the_profile_is_not_shown(self):
        self.user.gender = "a-private-word"
        self.user.save()

        response = self.client.get(
            reverse("admin:api_user_change", args=[self.user.pk])
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertNotContains(response, "a-private-word")
