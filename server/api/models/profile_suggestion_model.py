from django.db import models

from api.models.user_model import Language

SUGGESTION_TEXT_MAX_LENGTH = 100


class SuggestionKind(models.TextChoices):
    """The list of the profile a suggestion is about."""

    DIET = "diet", "Diet"
    ALLERGEN = "allergen", "Food allergen"
    GENDER = "gender", "Gender"
    PRONOUNS = "pronouns", "Pronouns"


class ProfileSuggestion(models.Model):
    """A value a user would like to find in a list of the profile.

    Read in the Django admin only. It has no author on purpose: it often says
    something about the person who sends it (docs/design/profile-suggestions.md).
    """

    kind = models.CharField(max_length=16, choices=SuggestionKind.choices)
    text = models.CharField(max_length=SUGGESTION_TEXT_MAX_LENGTH)
    # The language of the interface when the suggestion was sent.
    language = models.CharField(
        max_length=8, choices=Language.choices, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    # Ticked in the admin once a maintainer has decided what to do with it.
    reviewed = models.BooleanField(default=False)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.get_kind_display()}: {self.text}"
