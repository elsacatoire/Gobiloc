from decimal import Decimal

from django.db.models import DecimalField, Q, Sum, Value
from django.db.models.functions import Coalesce
from rest_framework import serializers

from api.models import User


def users_with_totals(flat_share, budget_ids):
    """The members of a flat, each with `total_expenses` paid in these budgets.

    One query. The budgets are budgets of this flat in one currency: amounts
    of two currencies are never added. A user may have expenses in a flat they
    left: they are not counted. ("users" is the reverse name of Expense.user.)
    """
    return flat_share.users.annotate(
        total_expenses=Coalesce(
            Sum("users__amount", filter=Q(users__budget__in=budget_ids)),
            Value(Decimal("0.00")),
            output_field=DecimalField(max_digits=12, decimal_places=2),
        )
    ).order_by("id")


class UserExpensesSerializer(serializers.ModelSerializer):
    """A flatmate with the total paid in one flat.

    `total_expenses` is computed by `users_with_totals` in the same
    query as the users. It is always sent as a JSON number.
    """

    total_expenses = serializers.DecimalField(
        max_digits=12, decimal_places=2, coerce_to_string=False, read_only=True
    )

    class Meta:
        model = User
        fields = ["id", "username", "total_expenses"]
