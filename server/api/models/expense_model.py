from django.db.models import (
    CASCADE,
    SET_NULL,
    DateTimeField,
    DecimalField,
    ForeignKey,
    Model,
    TextField,
)

from api.models.user_model import User


class Expense(Model):
    """What a member of the flat paid, in the currency of the budget."""

    budget = ForeignKey("Budget", related_name="expenses", on_delete=CASCADE)
    description = TextField()
    amount = DecimalField(max_digits=10, decimal_places=2)
    # Kept, without its payer, when the account of the payer is deleted.
    user = ForeignKey(User, related_name="expenses", on_delete=SET_NULL, null=True)
    date = DateTimeField()

    def __str__(self):
        return f"{self.description} - {self.amount} {self.budget.currency}"
