from django.db.models import (
    CASCADE,
    SET_NULL,
    DateTimeField,
    DecimalField,
    ForeignKey,
    Model,
)

from api.models.user_model import User


class Repayment(Model):
    """What a flatmate gave back to another, in the currency of the budget.

    Not an expense: it changes who owes whom, never what the flat spent.
    """

    budget = ForeignKey("Budget", related_name="repayments", on_delete=CASCADE)
    # Kept, without its person, when the account of the person is deleted.
    payer = ForeignKey(
        User, related_name="repayments_made", on_delete=SET_NULL, null=True
    )
    receiver = ForeignKey(
        User, related_name="repayments_received", on_delete=SET_NULL, null=True
    )
    amount = DecimalField(max_digits=10, decimal_places=2)
    date = DateTimeField()

    def __str__(self):
        return f"{self.payer} -> {self.receiver}: {self.amount} {self.budget.currency}"
