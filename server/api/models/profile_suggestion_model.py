# api/models/profile_suggestion_model.py

from django.db import models

from api.models.user_model import LANGUAGE_CHOICES

# What a suggestion is about: one of the lists of the profile.
SUGGESTION_KIND_CHOICES = [
    ("diet", "Diet"),
    ("allergen", "Food allergen"),
    ("gender", "Gender"),
    ("pronouns", "Pronouns"),
]

SUGGESTION_TEXT_MAX_LENGTH = 100


class ProfileSuggestion(models.Model):
    """A value a user would like to find in a list of the profile.

    It is a note for the maintainers, read in the Django admin: it changes no
    list, and no route gives it back. It has no author on purpose: a suggestion
    often says something about the person who sends it (a gender, an allergy),
    so it is kept without any link to an account (docs/design/profile-suggestions.md).
    """

    kind = models.CharField(max_length=16, choices=SUGGESTION_KIND_CHOICES)
    text = models.CharField(max_length=SUGGESTION_TEXT_MAX_LENGTH)
    # The language of the interface when the suggestion was sent: the
    # suggestions of gender and pronouns differ by language.
    language = models.CharField(
        max_length=8, choices=LANGUAGE_CHOICES, null=True, blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    # Ticked in the admin once a maintainer has decided what to do with it.
    reviewed = models.BooleanField(default=False)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.get_kind_display()}: {self.text}"
