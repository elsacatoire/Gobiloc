from django.conf import settings
from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import FlatShare, Invitation, User

PASSWORD = "a-Long-enough-passphrase-42"
OFF = {
    "login_ip": None,
    "login_account": None,
    "register_ip": None,
    "accept_invite_ip": None,
    "accept_invite_user": None,
}


class ThrottlingTest(APITestCase):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)
        self.user = User.objects.create_user(
            username="carol", email="carol@test.com", password=PASSWORD
        )

    def _login(self, email, password="wrong", **extra):
        return self.client.post(
            reverse("token_obtain_pair"),
            {"email": email, "password": password},
            format="json",
            **extra,
        )

    @override_settings(THROTTLE_RATES={**OFF, "login_account": "3/hour"})
    def test_login_is_limited_per_account_from_any_address(self):
        for attempt in range(3):
            response = self._login("Carol@test.com", REMOTE_ADDR=f"10.0.0.{attempt}")
            self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

        response = self._login("carol@test.com", PASSWORD, REMOTE_ADDR="10.0.0.9")

        self.assertEqual(response.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.assertIn("Retry-After", response.headers)

    @override_settings(THROTTLE_RATES={**OFF, "login_ip": "3/min"})
    def test_login_is_limited_per_address_across_accounts(self):
        for attempt in range(3):
            response = self._login(f"someone{attempt}@test.com")
            self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

        self.assertEqual(
            self._login("carol@test.com", PASSWORD).status_code,
            status.HTTP_429_TOO_MANY_REQUESTS,
        )
        # Another address is not affected.
        self.assertEqual(
            self._login("carol@test.com", PASSWORD, REMOTE_ADDR="10.1.1.1").status_code,
            status.HTTP_200_OK,
        )

    @override_settings(THROTTLE_RATES={**OFF, "register_ip": "2/hour"})
    def test_registration_is_limited_per_address(self):
        statuses = [
            self.client.post(
                reverse("user-list"),
                {
                    "username": f"user{n}",
                    "email": f"user{n}@test.com",
                    "password": PASSWORD,
                },
                format="json",
            ).status_code
            for n in range(3)
        ]

        self.assertEqual(
            statuses,
            [
                status.HTTP_201_CREATED,
                status.HTTP_201_CREATED,
                status.HTTP_429_TOO_MANY_REQUESTS,
            ],
        )

    @override_settings(THROTTLE_RATES={**OFF, "accept_invite_user": "2/hour"})
    def test_invitation_guesses_are_limited_per_user(self):
        flat = FlatShare.objects.create(name="Flat A")
        owner = User.objects.create_user(
            username="owner", email="owner@test.com", password=PASSWORD
        )
        Invitation.objects.create(invited_by=owner, flat_share=flat, code="real-code")
        self.client.force_authenticate(user=self.user)
        url = reverse("accept-invite-list")

        for guess in ("guess-1", "guess-2"):
            response = self.client.post(url, {"invitation_code": guess}, format="json")
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        response = self.client.post(
            url, {"invitation_code": "real-code"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.user.refresh_from_db()
        self.assertIsNone(self.user.flat_share)

    def _login_codes(self, forwarded_for):
        """Five logins from one connection, each with its own X-Forwarded-For."""
        return [
            self._login(
                f"someone{attempt}@test.com",
                HTTP_X_FORWARDED_FOR=forwarded_for(attempt),
            ).status_code
            for attempt in range(5)
        ]

    @override_settings(THROTTLE_RATES={**OFF, "login_ip": "3/min"})
    def test_a_forged_address_does_not_escape_the_limit(self):
        codes = self._login_codes(lambda attempt: f"10.9.8.{attempt}")

        self.assertEqual(codes, [401, 401, 401, 429, 429])

    @override_settings(
        THROTTLE_RATES={**OFF, "login_ip": "3/min"},
        REST_FRAMEWORK={**settings.REST_FRAMEWORK, "NUM_PROXIES": 1},
    )
    def test_behind_a_proxy_the_address_it_adds_is_the_one_that_counts(self):
        # The same client, whatever it writes before the address the proxy adds.
        codes = self._login_codes(lambda attempt: f"10.9.8.{attempt}, 203.0.113.7")
        self.assertEqual(codes, [401, 401, 401, 429, 429])

        # Another client behind the same proxy is not affected.
        other = self._login("carol@test.com", HTTP_X_FORWARDED_FOR="203.0.113.8")
        self.assertEqual(other.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_rates_are_off_during_the_test_run(self):
        for _ in range(25):
            self.assertEqual(
                self._login("carol@test.com").status_code,
                status.HTTP_401_UNAUTHORIZED,
            )
