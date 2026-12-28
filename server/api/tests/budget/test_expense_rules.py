from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import Expense
from api.tests.helpers import field_codes, make_budget, make_flat, make_user


class ExpenseRulesTest(APITestCase):
    def setUp(self):
        self.flat = make_flat("Flat A")
        self.other_flat = make_flat("Flat B")
        self.member = make_user("member", self.flat)
        self.flatmate = make_user("flatmate", self.flat)
        self.outsider = make_user("outsider", self.other_flat)

        self.budget = make_budget(self.flat, "Common")

        self.expense_url = reverse(
            "budget-expense-list",
            kwargs={"flat_pk": self.flat.pk, "budget_pk": self.budget.pk},
        )
        self.client.force_authenticate(user=self.member)

    def _post_expense(self, **fields):
        body = {
            "description": "Bread",
            "amount": "2.50",
            "date": "2026-12-24T10:00:00Z",
            **fields,
        }
        return self.client.post(self.expense_url, body, format="json")

    def _detail_url(self, expense_id):
        return reverse(
            "budget-expense-detail",
            kwargs={
                "flat_pk": self.flat.pk,
                "budget_pk": self.budget.pk,
                "pk": expense_id,
            },
        )

    def test_payer_defaults_to_the_logged_in_user(self):
        response = self._post_expense()

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["user"], self.member.pk)

    def test_payer_can_be_a_flatmate(self):
        response = self._post_expense(user=self.flatmate.pk)

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["user"], self.flatmate.pk)

    def test_payer_from_another_flat_is_refused(self):
        response = self._post_expense(user=self.outsider.pk)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(field_codes(response), [("user", "payer_not_in_flat")])
        self.assertEqual(Expense.objects.count(), 0)

    def test_negative_and_zero_amounts_are_refused(self):
        for amount in ("-500.00", "0", "0.00"):
            with self.subTest(amount=amount):
                response = self._post_expense(amount=amount)

                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertEqual(field_codes(response), [("amount", "min_value")])

        self.assertEqual(Expense.objects.count(), 0)

    def test_any_member_can_delete_an_expense_paid_by_another(self):
        expense_id = self._post_expense(user=self.flatmate.pk).data["id"]

        response = self.client.delete(self._detail_url(expense_id))

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Expense.objects.filter(pk=expense_id).exists())

    def test_someone_of_another_flat_cannot_delete_an_expense(self):
        expense_id = self._post_expense().data["id"]
        self.client.force_authenticate(user=self.outsider)

        response = self.client.delete(self._detail_url(expense_id))

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertTrue(Expense.objects.filter(pk=expense_id).exists())
