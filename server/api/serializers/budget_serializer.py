from rest_framework.serializers import BooleanField, ModelSerializer, ValidationError

from api.errors import ErrorCode
from api.models import Budget
from api.serializers.expense_serializer import ExpenseSerializer


class BudgetSerializer(ModelSerializer):
    expenses = ExpenseSerializer(many=True, read_only=True)
    is_main = BooleanField(read_only=True)

    class Meta:
        model = Budget
        fields = ["id", "name", "flat_share", "currency", "is_main", "expenses"]
        # The flat comes from the URL, never from the request body.
        read_only_fields = ["flat_share"]

    def validate_currency(self, value):
        # The expenses are numbers without a rate: another currency would change
        # their value. Sending the same currency again (PUT) is accepted.
        budget = self.instance
        if budget is not None and value != budget.currency and budget.expenses.exists():
            raise ValidationError(
                "The currency of a budget that has expenses cannot be changed.",
                code=ErrorCode.CURRENCY_NOT_CHANGEABLE,
            )
        return value
