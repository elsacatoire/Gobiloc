from decimal import Decimal

from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import Repayment
from api.tests.helpers import field_codes, make_budget, make_flat, make_user


class RepaymentRulesTest(APITestCase):
    """A repayment is between two members of the flat. Any member records or
    deletes it."""

    def setUp(self):
        self.flat = make_flat("Flat A")
        self.alice = make_user("alice", self.flat)
        self.bob = make_user("bob", self.flat)
        self.carol = make_user("carol", self.flat)
        self.outsider = make_user("outsider", make_flat("Flat B"))
        make_budget(self.flat, "Common")
        # An additional budget: the main one can never be deleted.
        self.budget = make_budget(self.flat, "Trip")
        self.client.force_authenticate(user=self.carol)

    def _url(self, name, **kwargs):
        return reverse(name, kwargs={"flat_pk": self.flat.pk, **kwargs})

    def _record(self, **fields):
        body = {
            "payer": self.bob.pk,
            "receiver": self.alice.pk,
            "amount": "12.50",
            "date": "2026-12-24T10:00:00Z",
            **fields,
        }
        url = self._url("budget-repayment-list", budget_pk=self.budget.pk)
        return self.client.post(url, body, format="json")

    def _delete(self, repayment_id):
        return self.client.delete(
            self._url(
                "budget-repayment-detail", budget_pk=self.budget.pk, pk=repayment_id
            )
        )

    def _read_budget(self):
        return self.client.get(self._url("flat-budget-detail", pk=self.budget.pk)).data

    def test_a_third_flatmate_records_it_and_the_budget_shows_it(self):
        response = self._record()

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(
            self._read_budget()["repayments"],
            [
                {
                    "id": response.data["id"],
                    "budget": self.budget.pk,
                    "payer": self.bob.pk,
                    "payer_username": "bob",
                    "receiver": self.alice.pk,
                    "receiver_username": "alice",
                    "amount": "12.50",
                    "date": "2026-12-24T10:00:00Z",
                }
            ],
        )

    def test_it_is_not_an_expense(self):
        self._record()

        self.assertEqual(self._read_budget()["expenses"], [])
        totals = self.client.get(
            self._url("flat-budget-users-with-expenses", pk=self.budget.pk)
        ).data
        self.assertEqual({row["total_expenses"] for row in totals}, {Decimal("0.00")})

    def test_what_is_refused(self):
        cases = (
            ({"receiver": self.bob.pk}, ("receiver", "repayment_to_oneself")),
            ({"payer": self.outsider.pk}, ("payer", "payer_not_in_flat")),
            ({"receiver": self.outsider.pk}, ("receiver", "receiver_not_in_flat")),
            ({"receiver": None}, ("receiver", "null")),
            ({"amount": "0.00"}, ("amount", "min_value")),
            ({"amount": "-5.00"}, ("amount", "min_value")),
        )
        for fields, error in cases:
            with self.subTest(fields=fields):
                response = self._record(**fields)

                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertEqual(field_codes(response), [error])

        self.assertEqual(Repayment.objects.count(), 0)

    def test_any_member_deletes_it(self):
        repayment_id = self._record().data["id"]

        response = self._delete(repayment_id)

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(self._read_budget()["repayments"], [])

    def test_it_is_not_found_through_another_budget(self):
        repayment_id = self._record().data["id"]
        self.budget = make_budget(self.flat, "Other")

        response = self._delete(repayment_id)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(Repayment.objects.count(), 1)

    def test_a_budget_with_a_repayment_is_not_deleted_and_keeps_its_currency(self):
        self._record()
        url = self._url("flat-budget-detail", pk=self.budget.pk)

        deletion = self.client.delete(url)
        change = self.client.patch(url, {"currency": "SEK"}, format="json")

        self.assertEqual(field_codes(deletion), [(None, "budget_has_expenses")])
        self.assertEqual(field_codes(change), [("currency", "currency_not_changeable")])

    def test_it_stays_without_the_name_when_an_account_is_deleted(self):
        self._record()

        self.bob.delete()

        (repayment,) = self._read_budget()["repayments"]
        self.assertIsNone(repayment["payer"])
        self.assertIsNone(repayment["payer_username"])
        self.assertEqual(repayment["receiver_username"], "alice")

    def test_reading_the_budgets_takes_as_many_queries_with_more_repayments(self):
        url = self._url("flat-budget-list")
        self._record()
        with CaptureQueriesContext(connection) as queries:
            self.client.get(url)
        expected = len(queries)
        for _ in range(3):
            self._record()

        with self.assertNumQueries(expected):
            self.client.get(url)
