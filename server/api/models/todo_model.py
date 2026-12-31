from django.db.models import (
    CASCADE,
    CharField,
    DateTimeField,
    ForeignKey,
    Model,
    TextChoices,
)


class TodoCategory(TextChoices):
    GROCERY = "grocery", "Groceries"
    CLEANING = "cleaning", "Cleaning"
    SHOPPING = "shopping", "Shopping"
    TASKLIST = "tasklist", "To do"
    OTHER = "other", "Other"


class Todo(Model):
    """A list of tasks of a flat share."""

    flat_share = ForeignKey("FlatShare", related_name="todos", on_delete=CASCADE)
    name = CharField(max_length=50)
    updated_at = DateTimeField(auto_now=True)
    category = CharField(
        max_length=20,
        choices=TodoCategory.choices,
        default=TodoCategory.OTHER,
    )

    def __str__(self):
        return self.name
