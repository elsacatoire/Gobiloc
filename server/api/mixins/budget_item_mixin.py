from django.db import transaction
from django.shortcuts import get_object_or_404

from api.models import Budget


class BudgetItemMixin:
    """The items of the budget of the URL, which must be in the flat of the URL."""

    def get_budget(self, budgets=Budget):
        return get_object_or_404(
            budgets, pk=self.kwargs["budget_pk"], flat_share_id=self.kwargs["flat_pk"]
        )

    def get_queryset(self):
        return super().get_queryset().filter(budget=self.get_budget())

    @transaction.atomic
    def perform_create(self, serializer):
        # Locked: a budget being deleted is waited for, then not found
        # (BudgetViewSet.perform_destroy).
        serializer.save(budget=self.get_budget(Budget.objects.select_for_update()))
