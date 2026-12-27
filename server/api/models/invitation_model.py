# api/models/invitation_model.py

from datetime import timedelta

from django.db import models
from django.utils import timezone

from api.models.user_model import User


class Invitation(models.Model):
    # A code can be used by any number of people for 7 days after its creation;
    # then it is refused and deleted.
    LIFETIME = timedelta(days=7)

    invited_by = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="sent_invitations"
    )
    flat_share = models.ForeignKey(
        "FlatShare", on_delete=models.CASCADE, related_name="invitations"
    )
    code = models.CharField(max_length=20, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.code}"

    @property
    def expires_at(self):
        return self.created_at + self.LIFETIME

    @property
    def is_expired(self):
        return self.expires_at <= timezone.now()

    @classmethod
    def delete_expired(cls):
        cls.objects.filter(created_at__lte=timezone.now() - cls.LIFETIME).delete()
