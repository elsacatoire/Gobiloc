from rest_framework.serializers import (
    BooleanField,
    CharField,
    ModelSerializer,
    ValidationError,
)

from api.errors import ErrorCode
from api.models import Budget, User
from api.serializers.expense_serializer import ExpenseSerializer
from api.serializers.repayment_serializer import RepaymentSerializer


class FormerFlatmateSerializer(ModelSerializer):
    # None once the account has been deleted.
    username = CharField(source="public_name", read_only=True)

    class Meta:
        model = User
        fields = ["id", "username"]


class BudgetSerializer(ModelSerializer):
    expenses = ExpenseSerializer(many=True, read_only=True)
    repayments = RepaymentSerializer(many=True, read_only=True)
    former_flatmates = FormerFlatmateSerializer(many=True, read_only=True)
    is_main = BooleanField(read_only=True)

    class Meta:
        model = Budget
        fields = [
            "id",
            "name",
            "flat_share",
            "currency",
            "is_main",
            "expenses",
            "repayments",
            "former_flatmates",
        ]
        # The flat comes from the URL, never from the request body.
        read_only_fields = ["flat_share"]

    def validate_currency(self, value):
        # The amounts are numbers without a rate: another currency would change
        # their value. Sending the same currency again (PUT) is accepted.
        budget = self.instance
        if budget is not None and value != budget.currency and budget.is_used:
            raise ValidationError(
                "The currency of a budget that is used cannot be changed.",
                code=ErrorCode.CURRENCY_NOT_CHANGEABLE,
            )
        return value
