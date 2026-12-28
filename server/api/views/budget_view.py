from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from api.errors import ErrorCode
from api.models.budget_model import Budget
from api.permissions import IsFlatMember
from api.serializers.budget_serializer import BudgetSerializer
from api.serializers.user_expense_serializer import (
    UserExpensesSerializer,
    users_with_totals,
)


class BudgetViewSet(ModelViewSet):
    serializer_class = BudgetSerializer
    permission_classes = [IsAuthenticated, IsFlatMember]

    def get_queryset(self):
        # Oldest first: the main budget of the flat opens the list.
        return (
            Budget.objects.filter(flat_share_id=self.kwargs["flat_pk"])
            .prefetch_related("expenses__user")
            .order_by("id")
        )

    def perform_create(self, serializer):
        # IsFlatMember has checked that flat_pk is the id of the user's flat.
        serializer.save(flat_share_id=int(self.kwargs["flat_pk"]))

    @transaction.atomic
    def perform_destroy(self, instance):
        # Locked until the end: an expense added meanwhile waits, then finds no budget,
        # instead of being accepted and deleted with a budget just found empty.
        budget = get_object_or_404(Budget.objects.select_for_update(), pk=instance.pk)
        # The main budget is the one every flat has: it is never deleted.
        if budget.is_main:
            raise ValidationError(
                "The main budget of a flat cannot be deleted.",
                code=ErrorCode.MAIN_BUDGET_NOT_DELETABLE,
            )
        # Deleting a budget would delete its expenses with it (CASCADE), and
        # change what the flatmates owe each other: only an empty one goes.
        if budget.expenses.exists():
            raise ValidationError(
                "A budget that has expenses cannot be deleted.",
                code=ErrorCode.BUDGET_HAS_EXPENSES,
            )
        budget.delete()

    @action(detail=True, methods=["get"])
    def users_with_expenses(self, request, flat_pk=None, pk=None):
        """What each member of the flat paid in this budget, in its currency."""
        budget = self.get_object()
        users = users_with_totals(budget.flat_share, [budget.pk])
        return Response(
            UserExpensesSerializer(users, many=True).data, status=status.HTTP_200_OK
        )
