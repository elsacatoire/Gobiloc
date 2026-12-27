# api/models/user_model.py

from django.contrib.auth.models import AbstractUser
from django.contrib.postgres.fields import ArrayField
from django.db import models
from django.utils import timezone

# The avatars a user can pick: file names, without extension, of the client.
AVATAR_CHOICES = [("avatar3", "Avatar 3"), ("avatar5", "Avatar 5")]

# The languages of the interface: the locales of the client (client/i18n/config.ts).
LANGUAGE_CHOICES = [("fr", "Français"), ("en", "English")]

# The writing styles of the interface (client/i18n/config.ts).
WRITING_STYLE_CHOICES = [("standard", "Standard"), ("inclusive", "Inclusive")]

# The diets a user can say they follow.
DIET_CHOICES = [
    ("omnivore", "Omnivore"),
    ("flexitarian", "Flexitarian"),
    ("vegetarian", "Vegetarian"),
    ("vegan", "Vegan"),
    ("pescatarian", "Pescatarian"),
    ("other", "Other"),
]

# The food allergens a user can say they avoid: the 14 allergens of annex II of
# the EU food-information regulation (1169/2011), the list restaurants use.
ALLERGEN_CHOICES = [
    ("gluten", "Cereals containing gluten"),
    ("crustaceans", "Crustaceans"),
    ("eggs", "Eggs"),
    ("fish", "Fish"),
    ("peanuts", "Peanuts"),
    ("soybeans", "Soybeans"),
    ("milk", "Milk"),
    ("nuts", "Tree nuts"),
    ("celery", "Celery"),
    ("mustard", "Mustard"),
    ("sesame", "Sesame"),
    ("sulphites", "Sulphur dioxide and sulphites"),
    ("lupin", "Lupin"),
    ("molluscs", "Molluscs"),
]

# What a user tells their flatmates about being reachable. No status is null.
STATUS_DO_NOT_DISTURB = "do_not_disturb"
STATUS_AWAY = "away"
STATUS_CHOICES = [
    (STATUS_DO_NOT_DISTURB, "Do not disturb"),
    (STATUS_AWAY, "Away"),
]

# The optional profile data a user can hide from their flatmates: each one has
# a `<name>_hidden` flag.
HIDEABLE_PROFILE_FIELDS = ("gender", "pronouns", "diet", "allergens")


class User(AbstractUser):
    """
    Represents a user entity that extends the default Django AbstractUser model,
    with additional fields for email, flat share association, and contact information.

    Attributes:
        email (EmailField): The user's email address, which must be unique and is used as the username field.
        first_name (CharField): The user's first name. This field is required and cannot be null.
        last_name (CharField): The user's last name. This field is required and cannot be null.
        flat_share (ForeignKey): A foreign key linking the user to a FlatShare object. If the associated
                                 flat share is deleted, this field is set to null. This field is optional.
        phone (CharField): The user's phone number, with a maximum length of 20 characters. This field is optional.
        date_updated (DateTimeField): The date and time when the user was last updated. This field is automatically
                                      set to the current date and time whenever the user is modified.
        USERNAME_FIELD (str): Specifies the field used as the unique identifier for the user. Set to "email".
        REQUIRED_FIELDS (list): A list of fields that are required when creating a user.
                                In this case, only "username" is required apart from the email.
    """

    email = models.EmailField(unique=True)
    first_name = models.CharField(null=False)
    last_name = models.CharField(null=False)
    flat_share = models.ForeignKey(
        "FlatShare",
        related_name="users",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    phone = models.CharField(max_length=20, null=True)
    # One of the pictures shipped with the client (client/public/images/).
    avatar = models.CharField(
        max_length=20, choices=AVATAR_CHOICES, default=AVATAR_CHOICES[0][0]
    )
    # The language and the writing style the user chose for the interface.
    # Null means "no choice yet": the client then keeps what the browser says
    # (cookie, Accept-Language). A default would override it at the first login.
    language = models.CharField(
        max_length=8, choices=LANGUAGE_CHOICES, null=True, blank=True
    )
    writing_style = models.CharField(
        max_length=16, choices=WRITING_STYLE_CHOICES, null=True, blank=True
    )
    # Optional profile data, shown to the flatmates. Null means "not given":
    # nothing is ever preselected, and emptying a field deletes the data.
    # Gender and pronouns are the user's own words, not a list to fit in.
    gender = models.CharField(max_length=50, null=True, blank=True)
    pronouns = models.CharField(max_length=50, null=True, blank=True)
    diet = models.CharField(max_length=16, choices=DIET_CHOICES, null=True, blank=True)
    # A list of codes of ALLERGEN_CHOICES; empty means "not given". An array
    # column rather than a table or a JSON text: the database is PostgreSQL
    # everywhere, the list is closed and short, and each item is validated
    # against the choices by the field itself.
    allergens = ArrayField(
        models.CharField(max_length=16, choices=ALLERGEN_CHOICES),
        default=list,
        blank=True,
    )
    # True: the user keeps the data but the flatmates do not get it. Gender is
    # hidden unless the user decides to show it; the others are shown unless
    # the user hides them.
    gender_hidden = models.BooleanField(default=True)
    pronouns_hidden = models.BooleanField(default=False)
    diet_hidden = models.BooleanField(default=False)
    allergens_hidden = models.BooleanField(default=False)
    # The status is always shown to the flatmates. `away_until` is the last
    # day the user is away; it is kept only with the status "away", and the
    # status ends by itself the day after (see `status_has_ended`).
    status = models.CharField(
        max_length=16, choices=STATUS_CHOICES, null=True, blank=True
    )
    away_until = models.DateField(null=True, blank=True)
    date_updated = models.DateTimeField(auto_now=True)
    # password and username already exists in AbstractUser
    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username"]

    @property
    def has_flat(self):
        """A user belongs to one flat at most."""
        return self.flat_share_id is not None

    @property
    def status_has_ended(self):
        """True when the user said "away until" a day that is now over.

        The status then reads as "no status" for everyone, without a scheduler:
        the serializers leave it out, and the next update of the user deletes
        it. The day `away_until` itself still counts as away, since nobody
        knows at what time of that day the user comes back. Days are those of
        the server (`TIME_ZONE`).
        """
        return (
            self.status == STATUS_AWAY
            and self.away_until is not None
            and self.away_until < timezone.localdate()
        )
