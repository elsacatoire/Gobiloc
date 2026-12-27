# api/serializers/flat_share_serializer.py

# DTO

from rest_framework.serializers import ChoiceField, ModelSerializer, ValidationError

from api.currencies import CURRENCIES
from api.errors import ErrorCode
from api.models.flat_share_model import FlatShare
from api.serializers.user_serializer import BasicUserSerializer


class FlatSerializer(ModelSerializer):
    users = BasicUserSerializer(many=True, read_only=True)
    # The currency of the budget created with the flat. A flat has no currency
    # of its own: the field is read at creation only, and never returned. To
    # change it afterwards, update the budget (while it has no expense).
    currency = ChoiceField(choices=CURRENCIES, write_only=True, required=False)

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
