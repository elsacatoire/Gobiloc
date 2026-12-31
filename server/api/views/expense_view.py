from rest_framework.mixins import CreateModelMixin, DestroyModelMixin
from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import GenericViewSet

from api.mixins.budget_item_mixin import BudgetItemMixin
from api.models import Expense
from api.permissions import IsFlatMember
from api.serializers.expense_serializer import ExpenseSerializer


class ExpenseViewSet(
    BudgetItemMixin, CreateModelMixin, DestroyModelMixin, GenericViewSet
):
    queryset = Expense.objects.all()
    serializer_class = ExpenseSerializer
    permission_classes = [IsAuthenticated, IsFlatMember]
