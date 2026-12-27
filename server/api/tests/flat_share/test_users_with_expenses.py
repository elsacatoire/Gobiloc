from decimal import Decimal

from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import Budget, Expense, FlatShare, User


class UsersWithExpensesTest(APITestCase):
    def setUp(self):
        self.flat = FlatShare.objects.create(name="Flat A")
        self.former_flat = FlatShare.objects.create(name="Flat B")
        self.alice = self._user("alice")
        self.bob = self._user("bob")
        self.budget = Budget.objects.create(name="Common", flat_share=self.flat)
        self.former_budget = Budget.objects.create(
            name="Old", flat_share=self.former_flat
        )
        self.url = reverse("flat-users-with-expenses", kwargs={"pk": self.flat.pk})
        self.client.force_authenticate(user=self.alice)

    def _user(self, name):
        user = User.objects.create_user(
            username=name, email=f"{name}@test.com", password="password"
        )
        user.flat_share = self.flat
        user.save()
        return user

    def _expense(self, budget, user, amount):
        Expense.objects.create(
            budget=budget,
            description="x",
            amount=amount,
            user=user,
            date=timezone.now(),
        )

    def test_only_the_expenses_of_this_flat_are_counted(self):
        self._expense(self.former_budget, self.alice, "100.00")
        self._expense(self.budget, self.alice, "12.50")
        self._expense(self.budget, self.alice, "7.50")

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        totals = {row["username"]: row["total_expenses"] for row in response.data}
        self.assertEqual(totals, {"alice": Decimal("20.00"), "bob": Decimal("0.00")})

    def test_totals_are_json_numbers_for_every_user(self):
        self._expense(self.budget, self.alice, "20.00")

        rows = self.client.get(self.url).json()

        self.assertEqual(
            [(row["username"], row["total_expenses"]) for row in rows],
            [("alice", 20.0), ("bob", 0.0)],
        )
        self.assertTrue(all(type(row["total_expenses"]) is float for row in rows))

    def test_totals_are_computed_in_one_query(self):
        for _ in range(3):
            self._user(f"user{User.objects.count()}")
        self._expense(self.budget, self.bob, "5.00")

        # One query for the flat, one for the users with their totals.
        with self.assertNumQueries(2):
            self.client.get(self.url)

    def test_only_the_main_budget_is_counted(self):
        """Budgets can be in different currencies: their amounts are not added."""
        trip = Budget.objects.create(name="Trip", flat_share=self.flat, currency="SEK")
        self._expense(self.budget, self.alice, "20.00")
        self._expense(trip, self.alice, "900.00")
        self._expense(trip, self.bob, "300.00")

        response = self.client.get(self.url)

        totals = {row["username"]: row["total_expenses"] for row in response.data}
        self.assertEqual(totals, {"alice": Decimal("20.00"), "bob": Decimal("0.00")})
