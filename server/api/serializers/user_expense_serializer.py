from rest_framework import serializers

from api.models import User


class UserExpensesSerializer(serializers.ModelSerializer):
    """A flatmate with the total paid in one flat.

    `total_expenses` is computed by the view (`users_with_expenses`) in the same
    query as the users. It is always sent as a JSON number.
    """

    total_expenses = serializers.DecimalField(
        max_digits=12, decimal_places=2, coerce_to_string=False, read_only=True
    )

    class Meta:
        model = User
        fields = ["id", "username", "total_expenses"]
