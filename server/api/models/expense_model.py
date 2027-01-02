from django.db.models import (
    CASCADE,
    SET_NULL,
    DateTimeField,
    DecimalField,
    ForeignKey,
    Model,
    TextField,
    UniqueConstraint,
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

    @property
    def shared_by(self):
        """The ids of the people who share it, None for each deleted account."""
        return [share.user_id for share in self.shares.all()]

    def share_between(self, user_ids):
        """Write who shares it, for good: a later departure changes nothing."""
        ExpenseShare.objects.bulk_create(
            ExpenseShare(expense=self, user_id=user_id)
            for user_id in sorted(set(user_ids))
        )


class ExpenseShare(Model):
    """One of the people who share an expense, in equal parts."""

    expense = ForeignKey(Expense, related_name="shares", on_delete=CASCADE)
    # Kept, without its person, when the account is deleted: one person less would
    # make the part of the others bigger.
    user = ForeignKey(
        User, related_name="expense_shares", on_delete=SET_NULL, null=True
    )

    class Meta:
        # The client gives the cents that cannot be shared to the first ones.
        ordering = ["id"]
        constraints = [
            UniqueConstraint(fields=["expense", "user"], name="one_share_per_person")
        ]

    def __str__(self):
        return f"{self.expense}: {self.user}"
