from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import User
from api.tests.helpers import field_codes

PASSWORD = "a-Long-enough-passphrase-42"
NEW_PASSWORD = "another-Long-passphrase-77"


class PasswordAndEmailTest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="carol", email="carol@test.com", password=PASSWORD
        )
        self.other = User.objects.create_user(
            username="dave", email="dave@test.com", password=PASSWORD
        )
        self.detail_url = reverse("user-detail", kwargs={"pk": self.user.pk})
        self.change_url = reverse("user-change-password", kwargs={"pk": self.user.pk})
        self.token_url = reverse("token_obtain_pair")

    def _login(self, email, password):
        self.client.force_authenticate(user=None)
        return self.client.post(
            self.token_url, {"email": email, "password": password}, format="json"
        )

    def test_user_update_refuses_a_password(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.patch(self.detail_url, {"password": "a"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            field_codes(response), [("password", "password_change_not_allowed")]
        )
        self.assertEqual(
            self._login("carol@test.com", PASSWORD).status_code, status.HTTP_200_OK
        )

    def test_full_update_works_without_a_password(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.put(
            self.detail_url,
            {"username": "caroline", "email": "carol@test.com"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertEqual(self.user.username, "caroline")
        self.assertTrue(self.user.check_password(PASSWORD))

    def test_change_password_hashes_the_new_password(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.post(
            self.change_url,
            {"current_password": PASSWORD, "new_password": NEW_PASSWORD},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.user.refresh_from_db()
        self.assertNotEqual(self.user.password, NEW_PASSWORD)
        self.assertTrue(self.user.check_password(NEW_PASSWORD))
        self.assertEqual(
            self._login("carol@test.com", NEW_PASSWORD).status_code, status.HTTP_200_OK
        )
        self.assertEqual(
            self._login("carol@test.com", PASSWORD).status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_change_password_requires_the_current_password(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.post(
            self.change_url,
            {"current_password": "wrong", "new_password": NEW_PASSWORD},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            field_codes(response), [("current_password", "current_password_wrong")]
        )
        self.assertTrue(User.objects.get(pk=self.user.pk).check_password(PASSWORD))

    def test_change_password_applies_the_password_validators(self):
        self.client.force_authenticate(user=self.user)

        for weak, code in (
            ("a", "password_too_short"),
            ("12345678", "password_entirely_numeric"),
            ("password", "password_too_common"),
        ):
            with self.subTest(new_password=weak):
                response = self.client.post(
                    self.change_url,
                    {"current_password": PASSWORD, "new_password": weak},
                    format="json",
                )

                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertIn(("new_password", code), field_codes(response))

    def test_change_password_of_another_user_is_not_found(self):
        self.client.force_authenticate(user=self.other)

        response = self.client.post(
            self.change_url,
            {"current_password": PASSWORD, "new_password": NEW_PASSWORD},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(User.objects.get(pk=self.user.pk).check_password(PASSWORD))

    def test_login_ignores_the_case_of_the_email(self):
        response = self._login("  Carol@Test.COM ", PASSWORD)

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_email_is_lower_cased_on_update(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.patch(
            self.detail_url, {"email": "Carol.New@Test.com"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertEqual(self.user.email, "carol.new@test.com")

    def test_email_of_another_user_in_another_case_is_refused(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.patch(
            self.detail_url, {"email": "DAVE@test.com"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(field_codes(response), [("email", "email_taken")])


class ProfileUpdateTest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="carol", email="carol@test.com", password=PASSWORD
        )
        self.detail_url = reverse("user-detail", kwargs={"pk": self.user.pk})
        self.client.force_authenticate(user=self.user)

    def test_username_and_avatar_are_saved(self):
        response = self.client.patch(
            self.detail_url, {"username": "caro", "avatar": "avatar5"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertEqual((self.user.username, self.user.avatar), ("caro", "avatar5"))
        self.assertEqual(self.client.get(self.detail_url).data["avatar"], "avatar5")

    def test_unknown_avatar_is_refused(self):
        response = self.client.patch(
            self.detail_url, {"avatar": "../../etc/passwd"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.user.refresh_from_db()
        self.assertEqual(self.user.avatar, "avatar3")

    def test_username_of_someone_else_is_refused(self):
        User.objects.create_user(
            username="dave", email="dave@test.com", password=PASSWORD
        )

        response = self.client.patch(
            self.detail_url, {"username": "dave"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
