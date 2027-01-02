from django.db.models import CharField, Model


class FlatShare(Model):
    """A flat, with its members, lists, budgets and documents."""

    name = CharField(max_length=50)
    description = CharField(max_length=255, null=True)

    def __str__(self):
        return self.name

    def delete_if_empty(self):
        """Delete a flat that has no member left, with everything it holds."""
        if not self.users.exists():
            self.delete()
            self.users.model.delete_unused_placeholders()
