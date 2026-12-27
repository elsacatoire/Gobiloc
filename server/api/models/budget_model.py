# api/models/budget_model.py

from django.db.models import CASCADE, CharField, ForeignKey, Model

from api.models.flat_share_model import FlatShare

# Name of the budget created with each flat.
DEFAULT_BUDGET_NAME = "Budget commun"


class Budget(Model):
    name = CharField(max_length=100)
    flat_share = ForeignKey(FlatShare, related_name="budgets", on_delete=CASCADE)

    def __str__(self):
        return self.name
