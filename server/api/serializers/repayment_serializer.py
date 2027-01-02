from decimal import Decimal

from rest_framework import serializers

from api.errors import ErrorCode
from api.models import Repayment, User
from api.serializers.expense_serializer import check_is_flatmate


class RepaymentSerializer(serializers.ModelSerializer):
    # None once the account of the person has been deleted.
    payer_username = serializers.CharField(
        source="payer.public_name", read_only=True, default=None
    )
    receiver_username = serializers.CharField(
        source="receiver.public_name", read_only=True, default=None
    )
    amount = serializers.DecimalField(
        max_digits=10, decimal_places=2, min_value=Decimal("0.01")
    )
    payer = serializers.PrimaryKeyRelatedField(queryset=User.objects.all())
    receiver = serializers.PrimaryKeyRelatedField(queryset=User.objects.all())

    class Meta:
        model = Repayment
        fields = [
            "id",
            "budget",
            "payer",
            "payer_username",
            "receiver",
            "receiver_username",
            "amount",
            "date",
        ]
        # The budget comes from the URL, never from the request body.
        read_only_fields = ["budget"]

    def _check_can_settle(self, user, code):
        """A member of the flat, or someone who left and has an amount in the budget."""
        if user.has_amount_in(self.context["view"].kwargs["budget_pk"]):
            return user
        return check_is_flatmate(self, user, code)

    def validate_payer(self, user):
        return self._check_can_settle(user, ErrorCode.PAYER_NOT_IN_FLAT)

    def validate_receiver(self, user):
        return self._check_can_settle(user, ErrorCode.RECEIVER_NOT_IN_FLAT)

    def validate(self, attrs):
        if attrs["payer"] == attrs["receiver"]:
            raise serializers.ValidationError(
                {"receiver": "A flatmate cannot repay themselves."},
                code=ErrorCode.REPAYMENT_TO_ONESELF,
            )
        return attrs
