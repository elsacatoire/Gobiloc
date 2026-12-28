from django.db.models import (
    CASCADE,
    SET_NULL,
    CharField,
    DateTimeField,
    ForeignKey,
    Model,
    TextChoices,
)

from api.models.user_model import User

# Longer than any share link of the usual storages, short enough for a column.
URL_MAX_LENGTH = 2000


class DocumentCategory(TextChoices):
    LEASE = "lease", "Lease and contracts"
    INVENTORY = "inventory", "Inventory"
    INSURANCE = "insurance", "Insurance"
    BILL = "bill", "Bills and invoices"
    RULES = "rules", "House rules"
    OTHER = "other", "Other"


class Document(Model):
    """A link to a document of a flat, kept in a storage that is not Gobiloc.

    The server never requests `url`: it is checked when written
    (`DocumentSerializer`), then opened by the browser of a flatmate.
    """

    flat_share = ForeignKey("FlatShare", related_name="documents", on_delete=CASCADE)
    title = CharField(max_length=100)
    category = CharField(
        max_length=20,
        choices=DocumentCategory.choices,
        default=DocumentCategory.OTHER,
    )
    url = CharField(max_length=URL_MAX_LENGTH)
    note = CharField(max_length=255, blank=True, default="")
    # Kept, without its author, when the account of the author is deleted.
    added_by = ForeignKey(User, related_name="documents", on_delete=SET_NULL, null=True)
    created_at = DateTimeField(auto_now_add=True)
    updated_at = DateTimeField(auto_now=True)

    class Meta:
        ordering = ["category", "title", "id"]

    def __str__(self):
        return self.title
