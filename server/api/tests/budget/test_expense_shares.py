"""Who shares an expense: written with it, whatever the flat becomes."""

from importlib import import_module

from django.apps import apps
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import Expense, ExpenseShare
from api.tests.helpers import field_codes, make_budget, make_flat, make_user


class ExpenseSharesTest(APITestCase):
    def setUp(self):
        self.flat = make_flat("Flat A")
        self.alice = make_user("alice", self.flat)
        self.bob = make_user("bob", self.flat)
        self.carol = make_user("carol", self.flat)
        self.outsider = make_user("outsider", make_flat("Flat B"))
        self.budget = make_budget(self.flat)
        self.everyone = [self.alice.pk, self.bob.pk, self.carol.pk]
        self.client.force_authenticate(user=self.alice)

    def _add(self, **fields):
        url = reverse(
            "budget-expense-list",
            kwargs={"flat_pk": self.flat.pk, "budget_pk": self.budget.pk},
        )
        body = {
            "description": "Bread",
            "amount": "90.00",
            "date": "2026-12-24T10:00:00Z",
            **fields,
        }
        return self.client.post(url, body, format="json")

    def _read(self):
        """Who shares each expense, as the budget of the flat gives it."""
        url = reverse("flat-budget-list", kwargs={"flat_pk": self.flat.pk})
        (budget,) = self.client.get(url).data
        return [expense["shared_by"] for expense in budget["expenses"]]

    def test_everyone_present_shares_it_by_default(self):
        response = self._add()

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["shared_by"], self.everyone)
        self.assertEqual(self._read(), [self.everyone])

    def test_it_can_be_shared_by_some_without_the_payer(self):
        response = self._add(shared_by=[self.carol.pk, self.bob.pk, self.bob.pk])

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["shared_by"], [self.bob.pk, self.carol.pk])

    def test_lists_that_are_refused(self):
        cases = [
            ([self.alice.pk, self.outsider.pk], "sharer_not_in_flat"),
            ([self.alice.pk, 10**30], "sharer_not_in_flat"),
            ([], "invalid"),
            (None, "null"),
            ("everyone", "invalid"),
        ]
        for shared_by, code in cases:
            with self.subTest(shared_by=shared_by):
                response = self._add(shared_by=shared_by)

                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertEqual(field_codes(response), [("shared_by", code)])
        self.assertFalse(Expense.objects.exists())

    def test_a_departure_does_not_change_it(self):
        self._add()
        self.client.force_authenticate(user=self.carol)
        self.client.post(reverse("flat-leave", kwargs={"pk": self.flat.pk}))
        self.client.force_authenticate(user=self.alice)

        self._add()

        self.assertEqual(self._read(), [self.everyone, self.everyone[:2]])

    def test_an_arrival_does_not_change_it(self):
        self._add()
        dave = make_user("dave", self.flat)

        self._add()

        self.assertEqual(self._read(), [self.everyone, [*self.everyone, dave.pk]])

    def test_the_part_of_a_deleted_account_stays_without_the_person(self):
        self._add()

        self.alice.delete_account()
        self.carol.delete_account()

        self.client.force_authenticate(user=self.bob)
        ((first, second, third),) = self._read()
        self.assertEqual(second, self.bob.pk)
        # Two people, and neither is the account that was deleted.
        self.assertEqual(len({first, third, *self.everyone}), 5)

    def test_the_shares_go_with_the_expense(self):
        self._add()

        Expense.objects.get().delete()

        self.assertFalse(ExpenseShare.objects.exists())

    def test_reading_the_budgets_takes_as_many_queries_with_more_expenses(self):
        self._add()
        with CaptureQueriesContext(connection) as queries:
            self._read()
        expected = len(queries)
        for _ in range(3):
            self._add()

        with self.assertNumQueries(expected):
            self._read()

    def test_migration_shares_the_old_expenses_between_the_members(self):
        elsewhere = make_budget(self.outsider.flat_share)
        for budget, payer in [(self.budget, self.outsider), (elsewhere, None)]:
            Expense.objects.create(
                budget=budget,
                description="Old",
                amount=10,
                user=payer,
                date=timezone.now(),
            )
        migration = import_module("api.migrations.0025_share_existing_expenses")

        migration.share_between_members(apps, None)

        self.assertEqual(
            [expense.shared_by for expense in Expense.objects.order_by("pk")],
            [self.everyone, [self.outsider.pk]],
        )

    def test_the_admin_site_refuses_an_expense_that_nobody_shares(self):
        self.client.force_login(make_user("root", is_staff=True, is_superuser=True))
        url = reverse("admin:api_expense_add")
        expense = {
            "budget": self.budget.pk,
            "description": "Bread",
            "amount": "3.00",
            "user": self.alice.pk,
            "date_0": "2026-12-24",
            "date_1": "10:00:00",
            "shares-INITIAL_FORMS": 0,
        }

        self.client.post(url, {**expense, "shares-TOTAL_FORMS": 0})
        self.assertFalse(Expense.objects.exists())

        share = {"shares-TOTAL_FORMS": 1, "shares-0-user": self.bob.pk}
        self.client.post(url, {**expense, **share})
        self.assertEqual(Expense.objects.get().shared_by, [self.bob.pk])
