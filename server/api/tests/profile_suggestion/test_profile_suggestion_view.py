from django.contrib import admin
from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import ProfileSuggestion, User
from api.tests.helpers import field_codes

PASSWORD = "a-Long-enough-passphrase-42"
URL = reverse("profile-suggestion-list")


class ProfileSuggestionTest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="carol", email="carol@test.com", password=PASSWORD
        )
        self.client.force_authenticate(user=self.user)

    def _send(self, **body):
        return self.client.post(URL, body, format="json")

    def test_a_user_sends_a_suggestion(self):
        response = self._send(kind="diet", text="  Sans gluten ", language="fr")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(
            response.data, {"kind": "diet", "text": "Sans gluten", "language": "fr"}
        )
        suggestion = ProfileSuggestion.objects.get()
        self.assertEqual(
            (suggestion.kind, suggestion.text, suggestion.language),
            ("diet", "Sans gluten", "fr"),
        )
        self.assertFalse(suggestion.reviewed)

    def test_every_kind_is_accepted_and_the_language_is_optional(self):
        for kind in ("diet", "allergen", "gender", "pronouns"):
            response = self._send(kind=kind, text="something")
            self.assertEqual(response.status_code, status.HTTP_201_CREATED, kind)

        self.assertEqual(ProfileSuggestion.objects.count(), 4)
        self.assertIsNone(ProfileSuggestion.objects.first().language)

    def test_a_suggestion_keeps_no_link_to_its_author(self):
        self._send(kind="gender", text="Demi-girl")

        fields = {field.name for field in ProfileSuggestion._meta.get_fields()}
        self.assertEqual(
            fields, {"id", "kind", "text", "language", "created_at", "reviewed"}
        )

    def test_a_suggestion_changes_no_profile(self):
        self._send(kind="gender", text="Demi-girl")

        self.user.refresh_from_db()
        self.assertIsNone(self.user.gender)

    def test_the_client_cannot_mark_a_suggestion_as_reviewed(self):
        self._send(kind="diet", text="Halal", reviewed=True)

        self.assertFalse(ProfileSuggestion.objects.get().reviewed)

    def test_an_anonymous_request_is_refused(self):
        self.client.force_authenticate(user=None)

        response = self._send(kind="diet", text="Halal")

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(response.data["code"], "not_authenticated")
        self.assertEqual(ProfileSuggestion.objects.count(), 0)

    def test_refused_inputs(self):
        cases = [
            ({"text": "Halal"}, ("kind", "required")),
            ({"kind": "diet"}, ("text", "required")),
            ({"kind": "diet", "text": "   "}, ("text", "blank")),
            ({"kind": "hobby", "text": "Chess"}, ("kind", "invalid_choice")),
            ({"kind": "diet", "text": "x" * 101}, ("text", "max_length")),
            ({"kind": "diet", "text": "one\ntwo"}, ("text", "invalid")),
            (
                {"kind": "diet", "text": "Halal", "language": "xx"},
                ("language", "invalid_choice"),
            ),
        ]
        for body, error in cases:
            response = self._send(**body)
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST, body)
            self.assertEqual(response.data["code"], "validation_error")
            self.assertEqual(field_codes(response), [error])

        self.assertEqual(ProfileSuggestion.objects.count(), 0)

    def test_the_longest_text_is_accepted(self):
        response = self._send(kind="diet", text="x" * 100)

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_suggestions_cannot_be_read_changed_or_deleted(self):
        self._send(kind="diet", text="Halal")
        suggestion = ProfileSuggestion.objects.get()

        self.assertEqual(
            self.client.get(URL).status_code, status.HTTP_405_METHOD_NOT_ALLOWED
        )
        for method in ("get", "put", "patch", "delete"):
            response = getattr(self.client, method)(f"{URL}{suggestion.pk}/")
            self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND, method)
        self.assertEqual(ProfileSuggestion.objects.count(), 1)


class ProfileSuggestionLimitTest(APITestCase):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)
        self.user = User.objects.create_user(
            username="carol", email="carol@test.com", password=PASSWORD
        )
        self.other = User.objects.create_user(
            username="dave", email="dave@test.com", password=PASSWORD
        )

    def _send(self, user):
        self.client.force_authenticate(user=user)
        return self.client.post(URL, {"kind": "diet", "text": "Halal"}, format="json")

    @override_settings(THROTTLE_RATES={"profile_suggestion_user": "2/day"})
    def test_sending_is_limited_per_user(self):
        statuses = [self._send(self.user).status_code for _ in range(2)]
        self.assertEqual(statuses, [status.HTTP_201_CREATED] * 2)

        response = self._send(self.user)

        self.assertEqual(response.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.assertEqual(response.data["code"], "suggestion_limit_reached")
        self.assertEqual(response.data["errors"], [])
        self.assertIn("Retry-After", response.headers)
        self.assertEqual(ProfileSuggestion.objects.count(), 2)
        # Another user is not affected.
        self.assertEqual(self._send(self.other).status_code, status.HTTP_201_CREATED)


class ProfileSuggestionAdminTest(APITestCase):
    def test_the_maintainers_review_the_suggestions_in_the_admin(self):
        ProfileSuggestion.objects.create(kind="allergen", text="Kiwi")
        staff = User.objects.create_superuser(
            username="admin", email="admin@test.com", password=PASSWORD
        )
        self.client.force_login(staff)

        response = self.client.get(reverse("admin:api_profilesuggestion_changelist"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertContains(response, "Kiwi")

    def test_a_suggestion_is_not_written_in_the_admin(self):
        model_admin = admin.site._registry[ProfileSuggestion]

        self.assertFalse(model_admin.has_add_permission(None))
        self.assertIn("text", model_admin.readonly_fields)
