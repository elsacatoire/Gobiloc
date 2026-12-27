from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from api.currencies import CURRENCIES, DEFAULT_CURRENCY
from api.models import Budget, Expense, FlatShare, User
from api.tests.helpers import field_codes


class BudgetCurrencyTest(APITestCase):
    """The currency of a budget: chosen when it is created, never changed."""

    def setUp(self):
        self.flat = FlatShare.objects.create(name="Flat")
        self.user = User.objects.create_user(
            username="alice", email="alice@test.com", password="password"
        )
        self.user.flat_share = self.flat
        self.user.save()
        self.budget = Budget.objects.create(
            name="Common", flat_share=self.flat, currency="USD"
        )
        self.list_url = reverse("flat-budget-list", kwargs={"flat_pk": self.flat.pk})
        self.detail_url = reverse(
            "flat-budget-detail",
            kwargs={"flat_pk": self.flat.pk, "pk": self.budget.pk},
        )

        self.other_flat = FlatShare.objects.create(name="Other flat")
        self.outsider = User.objects.create_user(
            username="mallory", email="mallory@test.com", password="password"
        )
        self.outsider.flat_share = self.other_flat
        self.outsider.save()

        self.client.force_authenticate(user=self.user)

    def test_the_supported_currencies_are_iso_codes_with_the_default(self):
        self.assertIn(DEFAULT_CURRENCY, CURRENCIES)
        for code in CURRENCIES:
            self.assertRegex(code, r"^[A-Z]{3}$")

    def test_a_budget_is_in_the_default_currency_when_none_is_given(self):
        budget = Budget.objects.create(name="Old", flat_share=self.flat)

        self.assertEqual(budget.currency, "EUR")

    def test_the_currency_is_returned(self):
        response = self.client.get(self.detail_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["currency"], "USD")

    def test_the_currency_is_chosen_at_creation(self):
        response = self.client.post(
            self.list_url, {"name": "Holidays", "currency": "CHF"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["currency"], "CHF")
        self.assertEqual(Budget.objects.get(pk=response.data["id"]).currency, "CHF")

    def test_a_budget_created_without_a_currency_is_in_euros(self):
        response = self.client.post(self.list_url, {"name": "Holidays"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["currency"], "EUR")

    def test_an_unknown_currency_is_refused(self):
        for currency in ("XXX", "eur", "", None):
            response = self.client.post(
                self.list_url, {"name": "Holidays", "currency": currency}, format="json"
            )

            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
            self.assertEqual(response.data["code"], "validation_error")
            self.assertEqual(
                [field for field, _ in field_codes(response)], ["currency"]
            )
        self.assertEqual(
            field_codes(
                self.client.post(
                    self.list_url, {"name": "x", "currency": "XXX"}, format="json"
                )
            ),
            [("currency", "invalid_choice")],
        )
        self.assertEqual(self.flat.budgets.count(), 1)

    def test_the_currency_cannot_be_changed(self):
        Expense.objects.create(
            budget=self.budget,
            description="Rent",
            amount="100.00",
            user=self.user,
            date="2026-01-01T00:00:00Z",
        )

        for method in (self.client.patch, self.client.put):
            response = method(
                self.detail_url, {"name": "Renamed", "currency": "EUR"}, format="json"
            )

            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
            self.assertEqual(
                field_codes(response), [("currency", "currency_not_changeable")]
            )

        self.budget.refresh_from_db()
        self.assertEqual((self.budget.name, self.budget.currency), ("Common", "USD"))

    def test_an_update_may_repeat_the_currency(self):
        response = self.client.put(
            self.detail_url, {"name": "Renamed", "currency": "USD"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.budget.refresh_from_db()
        self.assertEqual((self.budget.name, self.budget.currency), ("Renamed", "USD"))

    def test_an_update_without_a_currency_keeps_it(self):
        for method in (self.client.patch, self.client.put):
            response = method(self.detail_url, {"name": "Renamed"}, format="json")

            self.assertEqual(response.status_code, status.HTTP_200_OK)
            self.assertEqual(response.data["currency"], "USD")

    def test_a_member_of_another_flat_cannot_read_the_currency(self):
        self.client.force_authenticate(user=self.outsider)

        for url in (self.list_url, self.detail_url):
            response = self.client.get(url)

            self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
            self.assertNotIn("USD", str(response.data))

    def test_a_member_of_another_flat_cannot_open_a_budget(self):
        self.client.force_authenticate(user=self.outsider)

        response = self.client.post(
            self.list_url, {"name": "Theirs", "currency": "CHF"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.flat.budgets.count(), 1)

    def test_a_member_of_another_flat_cannot_touch_the_currency(self):
        self.client.force_authenticate(user=self.outsider)

        for method in (self.client.patch, self.client.put):
            for currency in ("EUR", "USD"):
                response = method(
                    self.detail_url, {"name": "x", "currency": currency}, format="json"
                )

                # Refused as a non-member, before the currency is looked at.
                self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
                self.assertEqual(response.data["code"], "not_flat_member")

        self.budget.refresh_from_db()
        self.assertEqual((self.budget.name, self.budget.currency), ("Common", "USD"))


class FlatCurrencyTest(APITestCase):
    """The currency given with a new flat is the one of its budget."""

    def setUp(self):
        self.user = User.objects.create_user(
            username="alice", email="alice@test.com", password="password"
        )
        self.client.force_authenticate(user=self.user)
        self.url = reverse("flat-list")

    def test_the_budget_of_a_new_flat_is_in_the_chosen_currency(self):
        response = self.client.post(
            self.url, {"name": "New flat", "currency": "GBP"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertNotIn("currency", response.data)
        flat = FlatShare.objects.get(pk=response.data["id"])
        self.assertEqual(list(flat.budgets.values_list("currency", flat=True)), ["GBP"])

    def test_the_budget_of_a_new_flat_is_in_euros_by_default(self):
        response = self.client.post(self.url, {"name": "New flat"}, format="json")

        flat = FlatShare.objects.get(pk=response.data["id"])
        self.assertEqual(list(flat.budgets.values_list("currency", flat=True)), ["EUR"])

    def test_a_flat_is_not_created_with_an_unknown_currency(self):
        response = self.client.post(
            self.url, {"name": "New flat", "currency": "XXX"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(field_codes(response), [("currency", "invalid_choice")])
        self.assertEqual(FlatShare.objects.count(), 0)
        self.assertEqual(Budget.objects.count(), 0)
        self.user.refresh_from_db()
        self.assertIsNone(self.user.flat_share)

    def test_the_currency_cannot_be_changed_through_the_flat(self):
        flat_id = self.client.post(
            self.url, {"name": "New flat", "currency": "GBP"}, format="json"
        ).data["id"]
        detail_url = reverse("flat-detail", kwargs={"pk": flat_id})

        for method in (self.client.patch, self.client.put):
            response = method(
                detail_url, {"name": "Renamed", "currency": "EUR"}, format="json"
            )

            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
            self.assertEqual(
                field_codes(response), [("currency", "currency_not_changeable")]
            )

        flat = FlatShare.objects.get(pk=flat_id)
        self.assertEqual(flat.name, "New flat")
        self.assertEqual(list(flat.budgets.values_list("currency", flat=True)), ["GBP"])
