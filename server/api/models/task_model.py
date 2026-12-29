from django.db import models
from django.db.models import BooleanField, CharField, DateTimeField, Model


class Task(Model):
    """A line of a list (`Todo`), done or not."""

    todo = models.ForeignKey("Todo", related_name="tasks", on_delete=models.CASCADE)
    content = CharField(max_length=127)
    done = BooleanField(default=False)
    update_date = DateTimeField(auto_now=True)

    class Meta:
        # Without an order, a task that is checked changes place at the next read.
        ordering = ["id"]
