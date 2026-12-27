from importlib import import_module

from django.apps import apps
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import Budget, FlatShare, User
from api.models.budget_model import DEFAULT_BUDGET_NAME


class DefaultBudgetTest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="alice", email="alice@test.com", password="password"
        )
        self.client.force_authenticate(user=self.user)

    def test_creating_a_flat_creates_its_budget(self):
        response = self.client.post(
            reverse("flat-list"), {"name": "New flat"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        flat = FlatShare.objects.get(pk=response.data["id"])
        self.assertEqual(
            list(flat.budgets.values_list("name", flat=True)), [DEFAULT_BUDGET_NAME]
        )

    def test_the_new_budget_is_listed_for_the_creator(self):
        flat_id = self.client.post(
            reverse("flat-list"), {"name": "New flat"}, format="json"
        ).data["id"]

        response = self.client.get(f"/api/v1/flat/{flat_id}/budget/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["expenses"], [])

    def test_migration_adds_a_budget_only_to_flats_without_one(self):
        empty = FlatShare.objects.create(name="No budget")
        equipped = FlatShare.objects.create(name="Has a budget")
        Budget.objects.create(name="Existing", flat_share=equipped)
        migration = import_module("api.migrations.0010_default_budget_for_flats")

        migration.add_missing_budgets(apps, None)
        migration.add_missing_budgets(apps, None)

        self.assertEqual(
            list(empty.budgets.values_list("name", flat=True)), [DEFAULT_BUDGET_NAME]
        )
        self.assertEqual(
            list(equipped.budgets.values_list("name", flat=True)), ["Existing"]
        )
