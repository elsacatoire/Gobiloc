# api/serializers/budget_serializer.py
from rest_framework.serializers import ModelSerializer, ValidationError

from api.errors import ErrorCode
from api.models.budget_model import Budget
from api.serializers.expense_serializer import ExpenseSerializer


class BudgetSerializer(ModelSerializer):
    expenses = ExpenseSerializer(many=True, read_only=True)

    class Meta:
        model = Budget
        fields = ["id", "name", "flat_share", "currency", "expenses"]
        # The flat comes from the URL, never from the request body.
        read_only_fields = ["flat_share"]

    def validate_currency(self, value):
        # Set at creation only. An update may repeat the currency of the
        # budget (a PUT sends every field), not change it.
        if self.instance is not None and value != self.instance.currency:
            raise ValidationError(
                "The currency of a budget cannot be changed: open a new budget.",
                code=ErrorCode.CURRENCY_NOT_CHANGEABLE,
            )
        return value
