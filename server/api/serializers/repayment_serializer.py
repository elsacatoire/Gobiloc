from decimal import Decimal

from rest_framework import serializers

from api.errors import ErrorCode
from api.models import Repayment, User
from api.serializers.expense_serializer import check_is_flatmate


class RepaymentSerializer(serializers.ModelSerializer):
    # None once the account of the person has been deleted.
    payer_username = serializers.CharField(
        source="payer.username", read_only=True, default=None
    )
    receiver_username = serializers.CharField(
        source="receiver.username", read_only=True, default=None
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

    def validate_payer(self, user):
        return check_is_flatmate(self, user, ErrorCode.PAYER_NOT_IN_FLAT)

    def validate_receiver(self, user):
        return check_is_flatmate(self, user, ErrorCode.RECEIVER_NOT_IN_FLAT)

    def validate(self, attrs):
        if attrs["payer"] == attrs["receiver"]:
            raise serializers.ValidationError(
                {"receiver": "A flatmate cannot repay themselves."},
                code=ErrorCode.REPAYMENT_TO_ONESELF,
            )
        return attrs
