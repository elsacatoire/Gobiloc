from django.db.models import (
    CASCADE,
    SET_NULL,
    CharField,
    DateTimeField,
    ForeignKey,
    Model,
)


class Todo(Model):
    """A list of tasks of a flat share, with an optional category."""

    flat_share = ForeignKey("FlatShare", related_name="todos", on_delete=CASCADE)
    name = CharField(max_length=50)
    updated_at = DateTimeField(auto_now=True)
    category = ForeignKey("Category", on_delete=SET_NULL, null=True)

    def __str__(self):
        return self.name
