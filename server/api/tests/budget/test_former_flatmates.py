"""What is left to settle with someone who left the flat, or deleted their account."""

from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import Expense, Repayment, User
from api.tests.helpers import field_codes, make_budget, make_flat, make_user


class FormerFlatmatesTest(APITestCase):
    def setUp(self):
        self.flat = make_flat("Flat A")
        self.alice = make_user("alice", self.flat)
        self.bob = make_user("bob", self.flat)
        self.carol = make_user("carol", self.flat, diet="vegan", phone="0600000000")
        self.budget = make_budget(self.flat)
        self._expense(self.budget, self.alice, [self.alice, self.bob, self.carol])
        self.client.force_authenticate(user=self.alice)

    def _expense(self, budget, payer, sharers):
        expense = Expense.objects.create(
            budget=budget,
            description="Groceries",
            amount=90,
            user=payer,
            date=timezone.now(),
        )
        expense.share_between(user.pk for user in sharers)
        return expense

    def _leave(self, user):
        self.client.force_authenticate(user=user)
        self.client.post(reverse("flat-leave", kwargs={"pk": user.flat_share_id}))
        self.client.force_authenticate(user=self.alice)

    def _delete_account(self, user):
        self.client.force_authenticate(user=user)
        response = self.client.delete(reverse("user-detail", kwargs={"pk": user.pk}))
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.client.force_authenticate(user=self.alice)

    def _read_budget(self):
        url = reverse("flat-budget-list", kwargs={"flat_pk": self.flat.pk})
        return self.client.get(url).data[0]

    def _former(self):
        return [dict(person) for person in self._read_budget()["former_flatmates"]]

    def _repay(self, payer_id, receiver_id):
        url = reverse(
            "budget-repayment-list",
            kwargs={"flat_pk": self.flat.pk, "budget_pk": self.budget.pk},
        )
        body = {
            "payer": payer_id,
            "receiver": receiver_id,
            "amount": "30.00",
            "date": "2026-12-24T10:00:00Z",
        }
        return self.client.post(url, body, format="json")

    def test_nobody_while_everyone_is_here(self):
        self.assertEqual(self._former(), [])

    def test_someone_who_left_is_given_with_their_name_only(self):
        self._leave(self.carol)

        self.assertEqual(self._former(), [{"id": self.carol.pk, "username": "carol"}])

    def test_someone_who_left_without_any_amount_is_not_given(self):
        self._leave(make_user("dave", self.flat))

        self.assertEqual(self._former(), [])

    def test_someone_who_comes_back_is_a_flatmate_again(self):
        self._leave(self.carol)
        User.objects.filter(pk=self.carol.pk).update(flat_share=self.flat)

        self.assertEqual(self._former(), [])

    def test_a_flatmate_records_the_repayment_of_someone_who_left(self):
        self._leave(self.carol)

        response = self._repay(self.carol.pk, self.alice.pk)

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["payer_username"], "carol")

    def test_someone_who_left_cannot_settle_in_a_budget_that_does_not_name_them(self):
        self._leave(self.carol)
        self.budget = make_budget(self.flat, "Trip")

        response = self._repay(self.carol.pk, self.alice.pk)

        self.assertEqual(field_codes(response), [("payer", "payer_not_in_flat")])
        self.assertFalse(Repayment.objects.exists())

    def test_someone_who_left_has_no_access(self):
        self._leave(self.carol)
        self.client.force_authenticate(user=self.carol)

        response = self._repay(self.carol.pk, self.alice.pk)

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(Repayment.objects.exists())

    def test_two_deleted_accounts_are_two_people_without_a_name(self):
        self._delete_account(self.bob)
        self._delete_account(self.carol)

        first, second = self._former()

        self.assertNotEqual(first["id"], second["id"])
        self.assertEqual([first["username"], second["username"]], [None, None])
        self.assertFalse(
            User.objects.filter(pk__in=[self.bob.pk, self.carol.pk]).exists()
        )

    def test_the_repayment_of_a_deleted_account_can_be_recorded(self):
        self._delete_account(self.carol)
        ((person),) = self._former()

        response = self._repay(person["id"], self.alice.pk)

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIsNone(response.data["payer_username"])

    def test_nothing_personal_stays_in_the_placeholder(self):
        self._delete_account(self.carol)

        placeholder = User.objects.get(is_placeholder=True)

        self.assertFalse(placeholder.is_active)
        self.assertFalse(placeholder.has_usable_password())
        # Like a new account, except for the fields below.
        blank = User(is_placeholder=True, is_active=False)
        set_by_us = {
            "id",
            "username",
            "email",
            "password",
            "date_joined",
            "date_updated",
        }
        for field in User._meta.concrete_fields:
            if field.name not in set_by_us:
                with self.subTest(field=field.name):
                    self.assertEqual(
                        getattr(placeholder, field.attname),
                        getattr(blank, field.attname),
                    )
        self.assertNotIn("carol", placeholder.username + placeholder.email)

    def test_an_account_without_any_amount_leaves_nothing(self):
        self._delete_account(make_user("dave", self.flat))

        self.assertFalse(User.objects.filter(is_placeholder=True).exists())

    def test_two_flats_cannot_link_the_same_deleted_account(self):
        self._leave(self.carol)
        other_flat = make_flat("Flat B")
        make_user("erin", other_flat)
        User.objects.filter(pk=self.carol.pk).update(flat_share=other_flat)
        self.carol.refresh_from_db()
        elsewhere = self._expense(make_budget(other_flat), self.carol, [self.carol])

        self._delete_account(self.carol)

        ((here),) = self._former()
        elsewhere.refresh_from_db()
        self.assertEqual(elsewhere.shared_by, [elsewhere.user_id])
        self.assertNotEqual(elsewhere.user_id, here["id"])

    def test_the_placeholders_go_with_the_flat(self):
        self._delete_account(self.carol)
        self._leave(self.bob)
        self.assertTrue(User.objects.filter(is_placeholder=True).exists())

        self._delete_account(self.alice)

        self.assertFalse(User.objects.filter(is_placeholder=True).exists())
        self.assertFalse(Expense.objects.exists())

    def test_reading_takes_as_many_queries_with_more_former_flatmates(self):
        self._leave(self.carol)
        with CaptureQueriesContext(connection) as queries:
            self._read_budget()
        expected = len(queries)
        self._leave(self.bob)
        for name in ("dave", "erin"):
            user = make_user(name, self.flat)
            self._expense(self.budget, user, [self.alice, user])
            self._leave(user)

        with self.assertNumQueries(expected):
            self._read_budget()
        self.assertEqual(len(self._former()), 4)

    def test_the_admin_site_keeps_the_amounts_and_hides_the_placeholders(self):
        root = make_user("root", is_staff=True, is_superuser=True)
        self.client.force_login(root)
        self.client.post(
            reverse("admin:api_user_delete", args=[self.carol.pk]), {"post": "yes"}
        )
        self.client.post(
            reverse("admin:api_user_changelist"),
            {
                "action": "delete_selected",
                "_selected_action": [self.bob.pk],
                "post": "yes",
            },
        )

        self.client.force_authenticate(user=self.alice)
        self.assertEqual(len(self._former()), 2)
        page = self.client.get(reverse("admin:api_user_changelist"))
        self.assertNotContains(page, "gobiloc.invalid")
