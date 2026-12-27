# api/models/budget_model.py

from django.db.models import CASCADE, CharField, ForeignKey, Model

from api.currencies import CURRENCY_CHOICES, DEFAULT_CURRENCY
from api.models.flat_share_model import FlatShare

# Name of the budget created with each flat.
DEFAULT_BUDGET_NAME = "Budget commun"


class Budget(Model):
    name = CharField(max_length=100)
    flat_share = ForeignKey(FlatShare, related_name="budgets", on_delete=CASCADE)
    # The currency of every amount of the budget (ISO 4217). Chosen when the
    # budget is created and never changed afterwards: its expenses would keep
    # their numbers and change value. Another currency is another budget.
    currency = CharField(
        max_length=3, choices=CURRENCY_CHOICES, default=DEFAULT_CURRENCY
    )

    def __str__(self):
        return self.name
