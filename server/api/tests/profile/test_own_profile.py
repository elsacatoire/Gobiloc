from datetime import timedelta

from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import FlatShare, User
from api.models.user_model import ALLERGEN_CHOICES
from api.tests.helpers import field_codes

PASSWORD = "a-Long-enough-passphrase-42"

PROFILE_FIELDS = (
    "gender",
    "pronouns",
    "diet",
    "status",
    "away_until",
)
# Gender is hidden from the flatmates unless the user shows it.
HIDDEN_FLAGS = {
    "gender_hidden": True,
    "pronouns_hidden": False,
    "diet_hidden": False,
    "allergens_hidden": False,
}


class OwnProfileTest(APITestCase):
    """The optional profile data a user keeps in their account."""

    def setUp(self):
        self.flat = FlatShare.objects.create(name="Flat A")
        self.user = User.objects.create_user(
            username="carol",
            email="carol@test.com",
            password=PASSWORD,
            flat_share=self.flat,
        )
        self.flatmate = User.objects.create_user(
            username="dave",
            email="dave@test.com",
            password=PASSWORD,
            flat_share=self.flat,
            gender="man",
            pronouns="he/him",
            diet="vegan",
            status="away",
            away_until="2027-01-03",
        )
        self.list_url = reverse("user-list")
        self.detail_url = reverse("user-detail", kwargs={"pk": self.user.pk})
        self.flatmate_url = reverse("user-detail", kwargs={"pk": self.flatmate.pk})

    def test_nothing_is_given_at_first(self):
        self.client.force_authenticate(user=self.user)

        data = self.client.get(self.list_url).data[0]

        for field in PROFILE_FIELDS:
            self.assertIsNone(data[field], msg=field)
        self.assertEqual(data["allergens"], [])
        for flag, default in HIDDEN_FLAGS.items():
            self.assertIs(data[flag], default, msg=flag)

    def test_registration_gives_nothing(self):
        response = self.client.post(
            self.list_url,
            {"username": "erin", "email": "erin@test.com", "password": PASSWORD},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        erin = User.objects.get(email="erin@test.com")
        for field in PROFILE_FIELDS:
            self.assertIsNone(getattr(erin, field), msg=field)
        self.assertEqual(erin.allergens, [])
        self.assertIs(erin.gender_hidden, True)

    def test_registration_can_carry_the_optional_profile(self):
        response = self.client.post(
            self.list_url,
            {
                "username": "erin",
                "email": "erin@test.com",
                "password": PASSWORD,
                "pronouns": "she/they",
                "allergens": ["sesame"],
                "gender": "woman",
                "gender_hidden": False,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        erin = User.objects.get(email="erin@test.com")
        self.assertEqual(erin.pronouns, "she/they")
        self.assertEqual(erin.allergens, ["sesame"])
        self.assertIs(erin.gender_hidden, False)

    def test_the_user_says_their_allergens(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.patch(
            self.detail_url,
            {"allergens": ["milk", "gluten", "milk"], "allergens_hidden": True},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # Each one once, in the order of the list of the regulation.
        self.assertEqual(response.data["allergens"], ["gluten", "milk"])
        self.assertIs(response.data["allergens_hidden"], True)
        self.user.refresh_from_db()
        self.assertEqual(self.user.allergens, ["gluten", "milk"])

        response = self.client.patch(self.detail_url, {"allergens": []}, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertEqual(self.user.allergens, [])

    def test_the_list_of_allergens_is_the_one_of_the_regulation(self):
        self.assertEqual(len(ALLERGEN_CHOICES), 14)
        self.client.force_authenticate(user=self.user)
        every = [code for code, _ in ALLERGEN_CHOICES]

        response = self.client.patch(
            self.detail_url, {"allergens": every}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["allergens"], every)

    def test_an_unknown_allergen_is_refused(self):
        self.client.force_authenticate(user=self.user)

        for body in (["milk", "kiwi"], "milk", None, [None]):
            response = self.client.patch(
                self.detail_url, {"allergens": body}, format="json"
            )

            self.assertEqual(
                response.status_code, status.HTTP_400_BAD_REQUEST, msg=body
            )
            self.assertEqual(response.data["code"], "validation_error")
        response = self.client.patch(
            self.detail_url, {"allergens": ["milk", "kiwi"]}, format="json"
        )
        self.assertEqual(field_codes(response), [("allergens.1", "invalid_choice")])
        self.user.refresh_from_db()
        self.assertEqual(self.user.allergens, [])

    def test_the_status_away_ends_after_the_return_date(self):
        """Past: no status. Today (the return day) and later: still away."""
        self.client.force_authenticate(user=self.flatmate)
        today = timezone.localdate()
        cases = (
            (today - timedelta(days=1), False),
            (today, True),
            (today + timedelta(days=1), True),
        )
        for away_until, still_away in cases:
            with self.subTest(away_until=away_until):
                User.objects.filter(pk=self.flatmate.pk).update(
                    status="away", away_until=away_until
                )

                for url in (self.list_url, self.flatmate_url):
                    response = self.client.get(url)
                    data = response.data[0] if url == self.list_url else response.data
                    if still_away:
                        self.assertEqual(data["status"], "away")
                        self.assertEqual(data["away_until"], str(away_until))
                    else:
                        self.assertIsNone(data["status"])
                        self.assertIsNone(data["away_until"])

    def test_the_next_update_deletes_a_status_that_has_ended(self):
        self.client.force_authenticate(user=self.flatmate)
        yesterday = timezone.localdate() - timedelta(days=1)
        User.objects.filter(pk=self.flatmate.pk).update(away_until=yesterday)

        response = self.client.patch(
            self.flatmate_url, {"pronouns": "he/they"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIsNone(response.data["status"])
        self.flatmate.refresh_from_db()
        self.assertIsNone(self.flatmate.status)
        self.assertIsNone(self.flatmate.away_until)

    def test_a_status_that_has_ended_can_be_set_again(self):
        self.client.force_authenticate(user=self.flatmate)
        today = timezone.localdate()
        yesterday = today - timedelta(days=1)
        tomorrow = today + timedelta(days=1)

        # A new date alone: away again, until that date.
        User.objects.filter(pk=self.flatmate.pk).update(away_until=yesterday)
        response = self.client.patch(
            self.flatmate_url, {"away_until": str(tomorrow)}, format="json"
        )
        self.assertEqual(response.data["status"], "away")
        self.assertEqual(response.data["away_until"], str(tomorrow))

        # "Away" alone: away again, without the old date.
        User.objects.filter(pk=self.flatmate.pk).update(away_until=yesterday)
        response = self.client.patch(
            self.flatmate_url, {"status": "away"}, format="json"
        )
        self.assertEqual(response.data["status"], "away")
        self.assertIsNone(response.data["away_until"])

    def test_a_return_date_in_the_past_is_not_a_status(self):
        self.client.force_authenticate(user=self.user)
        yesterday = timezone.localdate() - timedelta(days=1)

        response = self.client.patch(
            self.detail_url,
            {"status": "away", "away_until": str(yesterday)},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIsNone(response.data["status"])
        self.user.refresh_from_db()
        self.assertIsNone(self.user.status)
        self.assertIsNone(self.user.away_until)

    def test_the_user_fills_their_profile(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.patch(
            self.detail_url,
            {
                "gender": "non-binary",
                "pronouns": "they/them",
                "diet": "vegetarian",
                "status": "away",
                "away_until": "2027-01-10",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["gender"], "non-binary")
        self.assertEqual(response.data["pronouns"], "they/them")
        self.assertEqual(response.data["diet"], "vegetarian")
        self.assertEqual(response.data["status"], "away")
        self.assertEqual(response.data["away_until"], "2027-01-10")
        self.user.refresh_from_db()
        self.assertEqual(self.user.gender, "non-binary")
        self.assertEqual(str(self.user.away_until), "2027-01-10")

    def test_the_user_reads_what_they_hide(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.patch(
            self.detail_url, {"gender": "woman", "gender_hidden": True}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = self.client.get(self.detail_url).data
        self.assertEqual(data["gender"], "woman")
        self.assertIs(data["gender_hidden"], True)

    def test_each_item_can_be_deleted(self):
        self.client.force_authenticate(user=self.flatmate)

        response = self.client.patch(
            self.flatmate_url,
            {"gender": None, "pronouns": None, "diet": None, "status": None},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.flatmate.refresh_from_db()
        for field in PROFILE_FIELDS:
            self.assertIsNone(getattr(self.flatmate, field), msg=field)

    def test_an_empty_text_deletes_the_item(self):
        self.client.force_authenticate(user=self.flatmate)

        response = self.client.patch(
            self.flatmate_url, {"gender": "", "pronouns": "   "}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIsNone(response.data["gender"])
        self.assertIsNone(response.data["pronouns"])
        self.flatmate.refresh_from_db()
        self.assertIsNone(self.flatmate.gender)
        self.assertIsNone(self.flatmate.pronouns)

    def test_one_item_is_saved_without_the_others(self):
        self.client.force_authenticate(user=self.flatmate)

        response = self.client.patch(
            self.flatmate_url, {"diet": "omnivore"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.flatmate.refresh_from_db()
        self.assertEqual(self.flatmate.diet, "omnivore")
        self.assertEqual(self.flatmate.gender, "man")
        self.assertEqual(self.flatmate.status, "away")
        self.assertEqual(str(self.flatmate.away_until), "2027-01-03")

    def test_the_return_date_goes_with_the_status_away(self):
        self.client.force_authenticate(user=self.flatmate)

        response = self.client.patch(
            self.flatmate_url, {"status": "do_not_disturb"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIsNone(response.data["away_until"])
        self.flatmate.refresh_from_db()
        self.assertIsNone(self.flatmate.away_until)

    def test_a_return_date_without_the_status_away_is_not_kept(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.patch(
            self.detail_url, {"away_until": "2027-01-10"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertIsNone(self.user.away_until)

    def test_unknown_choices_are_refused(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.patch(
            self.detail_url, {"diet": "carnivore", "status": "busy"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["code"], "validation_error")
        self.assertCountEqual(
            field_codes(response),
            [("diet", "invalid_choice"), ("status", "invalid_choice")],
        )
        self.user.refresh_from_db()
        self.assertIsNone(self.user.diet)
        self.assertIsNone(self.user.status)

    def test_a_text_that_is_too_long_is_refused(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.patch(
            self.detail_url, {"gender": "x" * 51, "pronouns": "y" * 51}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertCountEqual(
            field_codes(response),
            [("gender", "max_length"), ("pronouns", "max_length")],
        )

    def test_a_wrong_date_is_refused(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.patch(
            self.detail_url,
            {"status": "away", "away_until": "soon"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(field_codes(response), [("away_until", "invalid")])

    def test_a_flatmate_cannot_use_the_account_route(self):
        """Flatmates read the public profile in the flat, never the account."""
        self.client.force_authenticate(user=self.user)
        body = {"username": "dave", "email": "dave@test.com", "gender": "changed"}

        responses = [
            self.client.get(self.flatmate_url),
            self.client.put(self.flatmate_url, body, format="json"),
            self.client.patch(self.flatmate_url, body, format="json"),
            self.client.delete(self.flatmate_url),
        ]

        for response in responses:
            self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.flatmate.refresh_from_db()
        self.assertEqual(self.flatmate.gender, "man")
        self.assertEqual(len(self.client.get(self.list_url).data), 1)

    def test_a_visitor_can_neither_read_nor_change_a_profile(self):
        responses = [
            self.client.get(self.list_url),
            self.client.get(self.flatmate_url),
            self.client.put(self.flatmate_url, {"gender": "changed"}, format="json"),
            self.client.patch(self.flatmate_url, {"gender": "changed"}, format="json"),
            self.client.delete(self.flatmate_url),
        ]

        for response in responses:
            self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.flatmate.refresh_from_db()
        self.assertEqual(self.flatmate.gender, "man")

    def test_deleting_the_account_deletes_the_profile_data(self):
        self.client.force_authenticate(user=self.flatmate)

        response = self.client.delete(self.flatmate_url)

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(User.objects.filter(pk=self.flatmate.pk).exists())
        self.assertFalse(User.objects.filter(gender="man").exists())
        self.assertFalse(User.objects.filter(pronouns="he/him").exists())
