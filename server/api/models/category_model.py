from django.db.models import CharField, Model


class Category(Model):
    """The kind of a list (grocery, cleaning…)."""

    name = CharField(max_length=50)
