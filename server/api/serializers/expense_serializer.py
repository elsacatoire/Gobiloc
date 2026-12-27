# api/serializers/expense_serializer.py
from decimal import Decimal

from rest_framework import serializers

from api.errors import ErrorCode
from api.models.expense_model import Expense
from api.models.user_model import User


class ExpenseSerializer(serializers.ModelSerializer):
    # None once the account of the payer has been deleted.
    username = serializers.CharField(
        source="user.username", read_only=True, default=None
    )
    amount = serializers.DecimalField(
        max_digits=10, decimal_places=2, min_value=Decimal("0.01")
    )
    # The payer: a member of the flat, the logged-in user when left out.
    user = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all(), required=False
    )

    class Meta:
        model = Expense
        fields = ["id", "budget", "description", "amount", "user", "username", "date"]
        # The budget comes from the URL, never from the request body.
        read_only_fields = ["budget"]

    def validate_user(self, user):
        flat_pk = int(self.context["view"].kwargs["flat_pk"])
        if user.flat_share_id != flat_pk:
            raise serializers.ValidationError(
                "The payer is not a member of this flat.",
                code=ErrorCode.PAYER_NOT_IN_FLAT,
            )
        return user
