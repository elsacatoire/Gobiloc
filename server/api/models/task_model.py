from django.db.models import (
    CASCADE,
    BooleanField,
    CharField,
    DateTimeField,
    ForeignKey,
    Model,
)


class Task(Model):
    """A line of a list (`Todo`), done or not."""

    todo = ForeignKey("Todo", related_name="tasks", on_delete=CASCADE)
    content = CharField(max_length=127)
    done = BooleanField(default=False)
    update_date = DateTimeField(auto_now=True)

    class Meta:
        # Without an order, a task that is checked changes place at the next read.
        ordering = ["id"]

    def __str__(self):
        return self.content
