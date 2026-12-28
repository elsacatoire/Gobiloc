from django.db import transaction
from rest_framework.serializers import (
    ChoiceField,
    CreateOnlyDefault,
    ModelSerializer,
    ValidationError,
)

from api.currencies import CURRENCIES, DEFAULT_CURRENCY
from api.errors import ErrorCode
from api.models import DEFAULT_BUDGET_NAME, Budget, FlatShare
from api.serializers.user_serializer import FlatmateSerializer


class FlatSerializer(ModelSerializer):
    users = FlatmateSerializer(many=True, read_only=True)
    # The currency of the budget created with the flat: read at creation only.
    currency = ChoiceField(
        choices=CURRENCIES, write_only=True, default=CreateOnlyDefault(DEFAULT_CURRENCY)
    )

    class Meta:
        model = FlatShare
        fields = ["id", "name", "description", "users", "currency"]

    def validate_currency(self, value):
        if self.instance is not None:
            raise ValidationError(
                "The currency is a field of the budget: change it there.",
                code=ErrorCode.CURRENCY_NOT_CHANGEABLE,
            )
        return value

    @transaction.atomic
    def create(self, validated_data):
        """Create the flat and its main budget."""
        currency = validated_data.pop("currency")
        flat_share = super().create(validated_data)
        Budget.objects.create(
            name=DEFAULT_BUDGET_NAME, flat_share=flat_share, currency=currency
        )
        return flat_share
