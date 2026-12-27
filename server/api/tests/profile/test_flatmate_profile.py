"""What the members of a flat read about each other, in `GET flat/{id}/`."""

from datetime import timedelta

from django.urls import reverse
from django.utils import timezone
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
            gender_hidden=False,
            pronouns="she/her",
            diet="vegetarian",
            allergens=["peanuts", "milk"],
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
                "avatar": "avatar3",
                "gender": "woman",
                "pronouns": "she/her",
                "diet": "vegetarian",
                "allergens": ["peanuts", "milk"],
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
            "allergens_hidden",
            "date_joined",
        ):
            self.assertNotIn(field, profile)

    def test_hidden_items_are_left_out(self):
        items = {"gender", "pronouns", "diet", "allergens"}
        for field in sorted(items):
            with self.subTest(field=field):
                User.objects.filter(pk=self.flatmate.pk).update(
                    **{f"{item}_hidden": item == field for item in items}
                )

                profile = self._read(self.reader)

                self.assertNotIn(field, profile)
                self.assertLessEqual(items - {field}, set(profile))

    def test_gender_is_hidden_unless_the_user_shows_it(self):
        """The default of a new account: gender hidden, the rest shown."""
        new = self._user(
            "new",
            self.flat,
            gender="man",
            pronouns="he/him",
            diet="vegan",
            allergens=["eggs"],
        )

        profile = self._read(self.reader, name="new")

        self.assertNotIn("gender", profile)
        self.assertEqual(profile["pronouns"], "he/him")
        self.assertEqual(profile["diet"], "vegan")
        self.assertEqual(profile["allergens"], ["eggs"])

        new.gender_hidden = False
        new.save()
        self.assertEqual(self._read(self.reader, name="new")["gender"], "man")

    def test_each_flatmate_has_their_own_avatar(self):
        User.objects.filter(pk=self.flatmate.pk).update(avatar="avatar5")

        self.assertEqual(self._read(self.reader)["avatar"], "avatar5")
        self.assertEqual(self._read(self.reader, name="reader")["avatar"], "avatar3")

    def test_the_status_away_ends_after_the_return_date(self):
        today = timezone.localdate()
        cases = (
            (today - timedelta(days=1), False),
            (today, True),
            (today + timedelta(days=1), True),
        )
        for away_until, still_away in cases:
            with self.subTest(away_until=away_until):
                User.objects.filter(pk=self.flatmate.pk).update(away_until=away_until)

                profile = self._read(self.reader)

                if still_away:
                    self.assertEqual(profile["status"], "away")
                    self.assertEqual(profile["away_until"], str(away_until))
                else:
                    self.assertNotIn("status", profile)
                    self.assertNotIn("away_until", profile)

    def test_a_status_without_a_date_does_not_end(self):
        User.objects.filter(pk=self.flatmate.pk).update(away_until=None)
        self.assertEqual(self._read(self.reader)["status"], "away")

        User.objects.filter(pk=self.flatmate.pk).update(status="do_not_disturb")
        self.assertEqual(self._read(self.reader)["status"], "do_not_disturb")

    def test_empty_items_are_left_out(self):
        self.assertEqual(
            self._read(self.flatmate, name="reader"),
            {"id": self.reader.pk, "username": "reader", "avatar": "avatar3"},
        )

    def test_the_status_cannot_be_hidden(self):
        User.objects.filter(pk=self.flatmate.pk).update(
            gender_hidden=True,
            pronouns_hidden=True,
            diet_hidden=True,
            allergens_hidden=True,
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
