from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import User
from api.tests.helpers import field_codes

PASSWORD = "a-Long-enough-passphrase-42"


class PreferencesTest(APITestCase):
    """The language and the writing style a user keeps in their account."""

    def setUp(self):
        self.user = User.objects.create_user(
            username="carol", email="carol@test.com", password=PASSWORD
        )
        self.other = User.objects.create_user(
            username="dave",
            email="dave@test.com",
            password=PASSWORD,
            language="fr",
            writing_style="standard",
        )
        self.list_url = reverse("user-list")
        self.detail_url = reverse("user-detail", kwargs={"pk": self.user.pk})
        self.other_url = reverse("user-detail", kwargs={"pk": self.other.pk})

    def test_an_account_has_no_choice_at_first(self):
        self.client.force_authenticate(user=self.user)

        data = self.client.get(self.list_url).data[0]

        self.assertIsNone(data["language"])
        self.assertIsNone(data["writing_style"])

    def test_registration_makes_no_choice(self):
        response = self.client.post(
            self.list_url,
            {"username": "erin", "email": "erin@test.com", "password": PASSWORD},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        erin = User.objects.get(email="erin@test.com")
        self.assertIsNone(erin.language)
        self.assertIsNone(erin.writing_style)

    def test_registration_can_carry_the_choices(self):
        response = self.client.post(
            self.list_url,
            {
                "username": "erin",
                "email": "erin@test.com",
                "password": PASSWORD,
                "language": "en",
                "writing_style": "inclusive",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["user"]["language"], "en")
        erin = User.objects.get(email="erin@test.com")
        self.assertEqual((erin.language, erin.writing_style), ("en", "inclusive"))

    def test_a_registration_with_an_unknown_choice_creates_no_account(self):
        response = self.client.post(
            self.list_url,
            {
                "username": "erin",
                "email": "erin@test.com",
                "password": PASSWORD,
                "language": "xx",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(field_codes(response), [("language", "invalid_choice")])
        self.assertFalse(User.objects.filter(email="erin@test.com").exists())

    def test_the_user_saves_their_choices(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.patch(
            self.detail_url,
            {"language": "en", "writing_style": "inclusive"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["language"], "en")
        self.assertEqual(response.data["writing_style"], "inclusive")
        self.user.refresh_from_db()
        self.assertEqual(
            (self.user.language, self.user.writing_style), ("en", "inclusive")
        )

    def test_one_choice_is_saved_without_the_other(self):
        self.client.force_authenticate(user=self.other)

        response = self.client.patch(
            self.other_url, {"writing_style": "inclusive"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.other.refresh_from_db()
        self.assertEqual(
            (self.other.language, self.other.writing_style), ("fr", "inclusive")
        )

    def test_a_choice_can_be_cleared(self):
        self.client.force_authenticate(user=self.other)

        response = self.client.patch(
            self.other_url, {"language": None, "writing_style": None}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.other.refresh_from_db()
        self.assertIsNone(self.other.language)
        self.assertIsNone(self.other.writing_style)

    def test_an_unknown_language_is_refused(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.patch(self.detail_url, {"language": "de"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["code"], "validation_error")
        self.assertEqual(field_codes(response), [("language", "invalid_choice")])
        self.user.refresh_from_db()
        self.assertIsNone(self.user.language)

    def test_an_unknown_writing_style_is_refused(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.patch(
            self.detail_url, {"writing_style": "neutral"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(field_codes(response), [("writing_style", "invalid_choice")])
        self.user.refresh_from_db()
        self.assertIsNone(self.user.writing_style)

    def test_another_user_cannot_read_my_choices(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.get(self.other_url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_another_user_cannot_change_my_choices(self):
        self.client.force_authenticate(user=self.user)

        for method in (self.client.patch, self.client.put):
            response = method(
                self.other_url,
                {
                    "username": "dave",
                    "email": "dave@test.com",
                    "language": "en",
                    "writing_style": "inclusive",
                },
                format="json",
            )
            self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

        self.other.refresh_from_db()
        self.assertEqual(
            (self.other.language, self.other.writing_style), ("fr", "standard")
        )

    def test_a_visitor_cannot_change_choices(self):
        response = self.client.patch(self.other_url, {"language": "en"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.other.refresh_from_db()
        self.assertEqual(self.other.language, "fr")
