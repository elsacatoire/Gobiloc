from django.db.models import CASCADE, CharField, ForeignKey, Model

from api.currencies import CURRENCY_CHOICES, DEFAULT_CURRENCY
from api.models.flat_share_model import FlatShare

# Name of the budget created with each flat.
DEFAULT_BUDGET_NAME = "Budget commun"


class Budget(Model):
    """The expenses of a flat, in one currency."""

    name = CharField(max_length=100)
    flat_share = ForeignKey(FlatShare, related_name="budgets", on_delete=CASCADE)
    # Locked once the budget is used (BudgetSerializer.validate_currency).
    currency = CharField(
        max_length=3, choices=CURRENCY_CHOICES, default=DEFAULT_CURRENCY
    )

    def __str__(self):
        return self.name

    @property
    def is_main(self):
        """True for the first budget of the flat, created with it and never deleted."""
        return not Budget.objects.filter(
            flat_share_id=self.flat_share_id, pk__lt=self.pk
        ).exists()

    @property
    def former_flatmates(self):
        """Those who have an amount here and are no longer in the flat, by id."""
        people = {}
        for expense in self.expenses.all():
            people[expense.user_id] = expense.user
            people.update({s.user_id: s.user for s in expense.shares.all()})
        for repayment in self.repayments.all():
            people[repayment.payer_id] = repayment.payer
            people[repayment.receiver_id] = repayment.receiver
        return [
            people[user_id]
            for user_id in sorted(filter(None, people))
            if people[user_id].flat_share_id != self.flat_share_id
        ]

    @property
    def is_used(self):
        """True when the budget holds amounts of money."""
        return self.expenses.exists() or self.repayments.exists()
