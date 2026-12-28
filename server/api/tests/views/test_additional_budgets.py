import threading
from decimal import Decimal
from unittest import mock

from django.db import connection
from django.test import TransactionTestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient, APITestCase

from api.models import Budget, Expense, FlatShare, User
from api.tests.helpers import field_codes


class AdditionalBudgetsTest(APITestCase):
    """A flat has a main budget, and additional ones that can be deleted."""

    def setUp(self):
        self.flat = FlatShare.objects.create(name="Flat")
        self.alice = self._user("alice", self.flat)
        self.bob = self._user("bob", self.flat)
        self.main = Budget.objects.create(name="Common", flat_share=self.flat)
        self.trip = Budget.objects.create(
            name="Trip", flat_share=self.flat, currency="SEK"
        )

        self.other_flat = FlatShare.objects.create(name="Other flat")
        self.outsider = self._user("mallory", self.other_flat)
        self.other_main = Budget.objects.create(
            name="Theirs", flat_share=self.other_flat
        )
        self.other_extra = Budget.objects.create(
            name="Theirs too", flat_share=self.other_flat
        )

        self.list_url = reverse("flat-budget-list", kwargs={"flat_pk": self.flat.pk})
        self.client.force_authenticate(user=self.alice)

    def _user(self, name, flat):
        user = User.objects.create_user(
            username=name, email=f"{name}@test.com", password="password"
        )
        user.flat_share = flat
        user.save()
        return user

    def _url(self, budget, flat=None):
        return reverse(
            "flat-budget-detail",
            kwargs={"flat_pk": (flat or self.flat).pk, "pk": budget.pk},
        )

    def _balance_url(self, budget, flat=None):
        return reverse(
            "flat-budget-users-with-expenses",
            kwargs={"flat_pk": (flat or self.flat).pk, "pk": budget.pk},
        )

    def _expense(self, budget, user, amount):
        return Expense.objects.create(
            budget=budget,
            description="x",
            amount=amount,
            user=user,
            date=timezone.now(),
        )

    # --- The main budget ---

    def test_the_first_budget_of_a_flat_is_its_main_budget(self):
        self.assertTrue(self.main.is_main)
        self.assertFalse(self.trip.is_main)
        # The oldest budget of each flat, not of the whole table.
        self.assertTrue(self.other_main.is_main)
        self.assertFalse(self.other_extra.is_main)

    def test_the_list_starts_with_the_main_budget_and_says_which_it_is(self):
        response = self.client.get(self.list_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            [(budget["name"], budget["is_main"]) for budget in response.data],
            [("Common", True), ("Trip", False)],
        )

    def test_is_main_cannot_be_written(self):
        response = self.client.patch(
            self._url(self.trip), {"is_main": True}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(response.data["is_main"])
        created = self.client.post(
            self.list_url, {"name": "Party", "is_main": True}, format="json"
        )
        self.assertFalse(created.data["is_main"])

    # --- Opening an additional budget ---

    def test_a_member_opens_an_additional_budget_with_its_own_currency(self):
        response = self.client.post(
            self.list_url, {"name": "Holidays", "currency": "CHF"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["currency"], "CHF")
        self.assertFalse(response.data["is_main"])
        self.assertEqual(response.data["expenses"], [])
        self.assertEqual(self.flat.budgets.count(), 3)
        # The other budgets keep their currency.
        self.main.refresh_from_db()
        self.assertEqual(self.main.currency, "EUR")

    def test_a_budget_needs_a_name(self):
        for body in ({}, {"name": ""}, {"name": "x" * 101}):
            response = self.client.post(self.list_url, body, format="json")

            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
            self.assertEqual([field for field, _ in field_codes(response)], ["name"])
        self.assertEqual(self.flat.budgets.count(), 2)

    # --- Deleting ---

    def test_an_additional_budget_without_expense_is_deleted(self):
        response = self.client.delete(self._url(self.trip))

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Budget.objects.filter(pk=self.trip.pk).exists())
        self.assertTrue(Budget.objects.filter(pk=self.main.pk).exists())

    def test_the_main_budget_is_never_deleted(self):
        response = self.client.delete(self._url(self.main))

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["code"], "validation_error")
        self.assertEqual(field_codes(response), [(None, "main_budget_not_deletable")])
        self.assertTrue(Budget.objects.filter(pk=self.main.pk).exists())

    def test_the_main_budget_stays_main_when_it_is_the_only_one_left(self):
        self.client.delete(self._url(self.trip))

        response = self.client.delete(self._url(self.main))

        self.assertEqual(field_codes(response), [(None, "main_budget_not_deletable")])
        self.assertEqual(self.flat.budgets.count(), 1)

    def test_the_main_budget_with_expenses_answers_that_it_is_the_main_one(self):
        self._expense(self.main, self.alice, "5.00")

        response = self.client.delete(self._url(self.main))

        self.assertEqual(field_codes(response), [(None, "main_budget_not_deletable")])

    def test_a_budget_that_has_expenses_is_not_deleted(self):
        expense = self._expense(self.trip, self.alice, "120.00")

        response = self.client.delete(self._url(self.trip))

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(field_codes(response), [(None, "budget_has_expenses")])
        self.assertTrue(Budget.objects.filter(pk=self.trip.pk).exists())
        self.assertTrue(Expense.objects.filter(pk=expense.pk).exists())

    def test_a_budget_can_be_deleted_once_its_expenses_are(self):
        expense = self._expense(self.trip, self.alice, "120.00")
        expense_url = reverse(
            "budget-expense-detail",
            kwargs={
                "flat_pk": self.flat.pk,
                "budget_pk": self.trip.pk,
                "pk": expense.pk,
            },
        )
        self.assertEqual(self.client.delete(expense_url).status_code, 204)

        response = self.client.delete(self._url(self.trip))

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

    def test_a_member_of_another_flat_cannot_delete_a_budget(self):
        self.client.force_authenticate(user=self.outsider)

        response = self.client.delete(self._url(self.trip))

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(response.data["code"], "not_flat_member")
        self.assertTrue(Budget.objects.filter(pk=self.trip.pk).exists())

    def test_a_budget_cannot_be_deleted_through_the_url_of_another_flat(self):
        self.client.force_authenticate(user=self.outsider)

        response = self.client.delete(self._url(self.trip, flat=self.other_flat))

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(Budget.objects.filter(pk=self.trip.pk).exists())

    def test_a_member_of_another_flat_cannot_open_a_budget(self):
        self.client.force_authenticate(user=self.outsider)

        response = self.client.post(self.list_url, {"name": "Mine"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.flat.budgets.count(), 2)

    # --- The balance of one budget ---

    def test_the_balance_of_a_budget_counts_its_expenses_only(self):
        self._expense(self.main, self.alice, "20.00")
        self._expense(self.trip, self.alice, "900.00")
        self._expense(self.trip, self.bob, "300.50")

        main = self.client.get(self._balance_url(self.main))
        trip = self.client.get(self._balance_url(self.trip))

        self.assertEqual(main.status_code, status.HTTP_200_OK)
        self.assertEqual(
            {row["username"]: row["total_expenses"] for row in main.data},
            {"alice": Decimal("20.00"), "bob": Decimal("0.00")},
        )
        self.assertEqual(
            {row["username"]: row["total_expenses"] for row in trip.data},
            {"alice": Decimal("900.00"), "bob": Decimal("300.50")},
        )

    def test_the_balance_lists_every_member_with_json_numbers(self):
        rows = self.client.get(self._balance_url(self.trip)).json()

        self.assertEqual(
            [(row["id"], row["username"], row["total_expenses"]) for row in rows],
            [(self.alice.pk, "alice", 0.0), (self.bob.pk, "bob", 0.0)],
        )

    def test_the_balance_is_refused_to_a_member_of_another_flat(self):
        self.client.force_authenticate(user=self.outsider)

        response = self.client.get(self._balance_url(self.trip))

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_the_balance_of_a_budget_of_another_flat_is_not_found(self):
        self.client.force_authenticate(user=self.outsider)

        response = self.client.get(self._balance_url(self.trip, flat=self.other_flat))

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_the_balance_only_answers_get(self):
        response = self.client.post(self._balance_url(self.trip), {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)


class DeleteBudgetWhileAnExpenseIsAddedTest(TransactionTestCase):
    """Two requests at the same time, each on its own database connection."""

    def test_an_expense_is_never_accepted_then_deleted_with_its_budget(self):
        flat = FlatShare.objects.create(name="Flat")
        alice = User.objects.create_user(
            username="alice", email="alice@test.com", password="password"
        )
        alice.flat_share = flat
        alice.save()
        Budget.objects.create(name="Common", flat_share=flat)
        trip = Budget.objects.create(name="Trip", flat_share=flat)
        added = []

        def add_expense():
            client = APIClient(raise_request_exception=False)
            client.force_authenticate(user=alice)
            url = reverse(
                "budget-expense-list",
                kwargs={"flat_pk": flat.pk, "budget_pk": trip.pk},
            )
            body = {"description": "x", "amount": "5.00", "date": timezone.now()}
            added.append(client.post(url, body, format="json").status_code)
            connection.close()

        request = threading.Thread(target=add_expense)
        delete = Budget.delete

        def delete_after_the_expense_arrives(budget):
            # The budget was found empty; the expense arrives just now.
            request.start()
            request.join(timeout=1)
            return delete(budget)

        client = APIClient()
        client.force_authenticate(user=alice)
        with mock.patch.object(Budget, "delete", delete_after_the_expense_arrives):
            response = client.delete(
                reverse(
                    "flat-budget-detail", kwargs={"flat_pk": flat.pk, "pk": trip.pk}
                )
            )
        request.join(timeout=10)

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        # The one who adds it is told that it failed: nothing is lost in silence.
        self.assertEqual(len(added), 1)
        self.assertNotEqual(added[0], status.HTTP_201_CREATED)
