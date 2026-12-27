from datetime import timedelta

from django.conf import settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import User

PASSWORD = "a-Long-enough-passphrase-42"


class LogoutTest(APITestCase):
    def setUp(self):
        User.objects.create_user(
            username="carol", email="carol@test.com", password=PASSWORD
        )
        response = self.client.post(
            reverse("token_obtain_pair"),
            {"email": "carol@test.com", "password": PASSWORD},
            format="json",
        )
        self.refresh = response.data["refresh"]

    def _refresh(self, token):
        return self.client.post(
            reverse("token_refresh"), {"refresh": token}, format="json"
        )

    def test_a_refresh_token_cannot_be_used_after_logout(self):
        response = self.client.post(
            reverse("token_logout"), {"refresh": self.refresh}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self._refresh(self.refresh).status_code, status.HTTP_401_UNAUTHORIZED
        )

    def test_logout_refuses_an_invalid_token(self):
        response = self.client.post(
            reverse("token_logout"), {"refresh": "not-a-token"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_a_rotated_refresh_token_cannot_be_reused(self):
        self.assertEqual(self._refresh(self.refresh).status_code, status.HTTP_200_OK)

        self.assertEqual(
            self._refresh(self.refresh).status_code, status.HTTP_401_UNAUTHORIZED
        )

    def test_token_lifetimes(self):
        self.assertEqual(
            settings.SIMPLE_JWT["ACCESS_TOKEN_LIFETIME"], timedelta(minutes=15)
        )
        self.assertEqual(
            settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"], timedelta(days=30)
        )
