from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from api.tests.helpers import make_flat, make_user

PASSWORD = "a-Long-enough-passphrase-42"
NEW_PASSWORD = "another-Long-passphrase-77"


class PasswordChangeSessionsTest(APITestCase):
    """A password change ends every session but the one that asked for it."""

    def setUp(self):
        self.flat = make_flat()
        self.user = make_user("carol", self.flat, password=PASSWORD)
        self.phone = self._login()
        self.laptop = self._login()

    def _login(self, email="carol@test.com", password=PASSWORD):
        response = self.client.post(
            reverse("token_obtain_pair"),
            {"email": email, "password": password},
            format="json",
        )
        return response.data

    def _read_account(self, tokens):
        return self.client.get(
            reverse("user-list"), HTTP_AUTHORIZATION=f"Bearer {tokens['access']}"
        )

    def _renew(self, tokens):
        return self.client.post(
            reverse("token_refresh"), {"refresh": tokens["refresh"]}, format="json"
        )

    def _change_password(self, tokens, current=PASSWORD):
        return self.client.post(
            reverse("user-change-password", kwargs={"pk": self.user.pk}),
            {"current_password": current, "new_password": NEW_PASSWORD},
            format="json",
            HTTP_AUTHORIZATION=f"Bearer {tokens['access']}",
        )

    def test_the_other_device_is_logged_out_at_once(self):
        self._change_password(self.phone)

        for tokens in (self.laptop, self.phone):
            self.assertEqual(
                self._read_account(tokens).status_code, status.HTTP_401_UNAUTHORIZED
            )
            response = self._renew(tokens)
            self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
            self.assertEqual(response.data["code"], "token_not_valid")

    def test_the_device_that_asked_stays_logged_in(self):
        tokens = self._change_password(self.phone).data

        self.assertEqual(self._read_account(tokens).status_code, status.HTTP_200_OK)
        renewed = self._renew(tokens)
        self.assertEqual(renewed.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self._read_account(renewed.data).status_code, status.HTTP_200_OK
        )

    def test_a_refused_change_ends_no_session(self):
        response = self._change_password(self.phone, current="wrong")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        for tokens in (self.laptop, self.phone):
            self.assertEqual(self._read_account(tokens).status_code, status.HTTP_200_OK)
            self.assertEqual(self._renew(tokens).status_code, status.HTTP_200_OK)

    def test_the_sessions_of_someone_else_are_kept(self):
        make_user("dave", self.flat, password=PASSWORD)
        dave = self._login("dave@test.com")

        self._change_password(self.phone)

        self.assertEqual(self._read_account(dave).status_code, status.HTTP_200_OK)
        self.assertEqual(self._renew(dave).status_code, status.HTTP_200_OK)

    def test_the_session_of_a_deleted_account_cannot_be_renewed(self):
        self.user.delete()

        self.assertEqual(
            self._renew(self.phone).status_code, status.HTTP_401_UNAUTHORIZED
        )
