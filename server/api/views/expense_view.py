from django.shortcuts import get_object_or_404
from rest_framework.mixins import CreateModelMixin, DestroyModelMixin
from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import GenericViewSet

from api.models.budget_model import Budget
from api.models.expense_model import Expense
from api.permissions import IsFlatMember
from api.serializers.expense_serializer import ExpenseSerializer


class ExpenseViewSet(GenericViewSet, CreateModelMixin, DestroyModelMixin):
    serializer_class = ExpenseSerializer
    permission_classes = [IsAuthenticated, IsFlatMember]

    def get_budget(self):
        """The budget named in the URL, which must belong to the flat of the URL."""
        return get_object_or_404(
            Budget, pk=self.kwargs["budget_pk"], flat_share_id=self.kwargs["flat_pk"]
        )

    def get_queryset(self):
        return Expense.objects.filter(budget=self.get_budget())

    def perform_create(self, serializer):
        payer = serializer.validated_data.get("user", self.request.user)
        serializer.save(budget=self.get_budget(), user=payer)
