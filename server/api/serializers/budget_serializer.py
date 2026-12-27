# api/serializers/budget_serializer.py
from rest_framework.serializers import BooleanField, ModelSerializer, ValidationError

from api.errors import ErrorCode
from api.models.budget_model import Budget
from api.serializers.expense_serializer import ExpenseSerializer


class BudgetSerializer(ModelSerializer):
    expenses = ExpenseSerializer(many=True, read_only=True)
    # The main budget of the flat (its first one) cannot be deleted.
    is_main = BooleanField(read_only=True)

    class Meta:
        model = Budget
        fields = ["id", "name", "flat_share", "currency", "is_main", "expenses"]
        # The flat comes from the URL, never from the request body.
        read_only_fields = ["flat_share"]

    def validate_currency(self, value):
        # The currency can change while the budget has no expense. After the
        # first one it is locked: expenses are numbers without a rate, and
        # would change value. An update may always repeat the currency of the
        # budget (a PUT sends every field).
        budget = self.instance
        if budget is not None and value != budget.currency and budget.expenses.exists():
            raise ValidationError(
                "The currency of a budget that has expenses cannot be changed.",
                code=ErrorCode.CURRENCY_NOT_CHANGEABLE,
            )
        return value
