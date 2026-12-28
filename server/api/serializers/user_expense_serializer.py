from decimal import Decimal

from django.db.models import DecimalField, Q, Sum, Value
from django.db.models.functions import Coalesce
from rest_framework import serializers

from api.models import User


def users_with_totals(flat_share, budget_ids):
    """The members of a flat, each with `total_expenses` paid in these budgets.

    The budgets must be in one currency. The expenses of someone who has left the
    flat are not counted.
    """
    return flat_share.users.annotate(
        total_expenses=Coalesce(
            Sum("expenses__amount", filter=Q(expenses__budget__in=budget_ids)),
            Value(Decimal("0.00")),
            output_field=DecimalField(max_digits=12, decimal_places=2),
        )
    ).order_by("id")


class UserExpensesSerializer(serializers.ModelSerializer):
    """A flatmate of `users_with_totals`, with the total as a JSON number."""

    total_expenses = serializers.DecimalField(
        max_digits=12, decimal_places=2, coerce_to_string=False, read_only=True
    )

    class Meta:
        model = User
        fields = ["id", "username", "total_expenses"]
