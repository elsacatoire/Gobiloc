"""What the members of a flat read about each other, in `GET flat/{id}/`."""

from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import FlatShare, User


class FlatmateProfileTest(APITestCase):
    def setUp(self):
        self.flat = FlatShare.objects.create(name="Flat A")
        self.other_flat = FlatShare.objects.create(name="Flat B")
        self.reader = self._user("reader", self.flat)
        self.flatmate = self._user(
            "flatmate",
            self.flat,
            gender="woman",
            pronouns="she/her",
            diet="vegetarian",
            status="away",
            away_until="2027-01-03",
            language="fr",
            writing_style="inclusive",
        )
        self.outsider = self._user("outsider", self.other_flat)
        self.homeless = self._user("homeless", None)
        self.url = reverse("flat-detail", kwargs={"pk": self.flat.pk})

    def _user(self, name, flat, **fields):
        return User.objects.create_user(
            username=name,
            email=f"{name}@test.com",
            password="password",
            flat_share=flat,
            **fields,
        )

    def _read(self, user, name="flatmate"):
        self.client.force_authenticate(user=user)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        return next(u for u in response.data["users"] if u["username"] == name)

    def test_a_flatmate_reads_the_public_profile(self):
        self.assertEqual(
            self._read(self.reader),
            {
                "id": self.flatmate.pk,
                "username": "flatmate",
                "gender": "woman",
                "pronouns": "she/her",
                "diet": "vegetarian",
                "status": "away",
                "away_until": "2027-01-03",
            },
        )

    def test_the_public_profile_has_no_email_and_no_preferences(self):
        profile = self._read(self.reader)

        for field in (
            "email",
            "password",
            "language",
            "writing_style",
            "gender_hidden",
            "pronouns_hidden",
            "diet_hidden",
            "date_joined",
        ):
            self.assertNotIn(field, profile)

    def test_hidden_items_are_left_out(self):
        for field in ("gender", "pronouns", "diet"):
            with self.subTest(field=field):
                User.objects.filter(pk=self.flatmate.pk).update(
                    gender_hidden=field == "gender",
                    pronouns_hidden=field == "pronouns",
                    diet_hidden=field == "diet",
                )

                profile = self._read(self.reader)

                self.assertNotIn(field, profile)
                shown = {"gender", "pronouns", "diet"} - {field}
                self.assertLessEqual(shown, set(profile))

    def test_empty_items_are_left_out(self):
        self.assertEqual(
            self._read(self.flatmate, name="reader"),
            {"id": self.reader.pk, "username": "reader"},
        )

    def test_the_status_cannot_be_hidden(self):
        User.objects.filter(pk=self.flatmate.pk).update(
            gender_hidden=True, pronouns_hidden=True, diet_hidden=True
        )

        profile = self._read(self.reader)

        self.assertEqual(profile["status"], "away")
        self.assertEqual(profile["away_until"], "2027-01-03")

    def test_the_user_is_in_the_list_with_the_same_public_view(self):
        User.objects.filter(pk=self.flatmate.pk).update(gender_hidden=True)

        profile = self._read(self.flatmate)

        self.assertNotIn("gender", profile)

    def test_the_flat_route_does_not_write_profiles(self):
        self.client.force_authenticate(user=self.reader)
        body = {
            "name": "Flat A",
            "users": [{"id": self.flatmate.pk, "gender": "changed", "status": None}],
        }

        for method in (self.client.put, self.client.patch):
            response = method(self.url, body, format="json")
            self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.flatmate.refresh_from_db()
        self.assertEqual(self.flatmate.gender, "woman")
        self.assertEqual(self.flatmate.status, "away")

    def test_another_flat_and_no_flat_get_nothing(self):
        for user in (self.outsider, self.homeless):
            self.client.force_authenticate(user=user)
            responses = [
                self.client.get(self.url),
                self.client.put(self.url, {"name": "x"}, format="json"),
                self.client.patch(self.url, {"name": "x"}, format="json"),
                self.client.delete(self.url),
            ]
            for response in responses:
                self.assertIn(
                    response.status_code,
                    (status.HTTP_404_NOT_FOUND, status.HTTP_405_METHOD_NOT_ALLOWED),
                    msg=user.username,
                )
            self.assertEqual(responses[0].status_code, status.HTTP_404_NOT_FOUND)
            self.assertNotIn("users", responses[0].data)

    def test_a_visitor_gets_nothing(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertNotIn("users", response.data)

    def test_someone_who_left_the_flat_no_longer_reads_it(self):
        self.reader.flat_share = None
        self.reader.save()
        self.client.force_authenticate(user=self.reader)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
