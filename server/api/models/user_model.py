from django.contrib.auth.models import AbstractUser
from django.contrib.postgres.fields import ArrayField
from django.db import models, transaction
from django.utils import timezone
from django.utils.crypto import get_random_string

# The lists below are kept by the client too: a client test compares them with this
# file (client/__test__/sharedLists.test.ts).


class Avatar(models.TextChoices):
    """A picture shipped with the client: its file name, without extension."""

    AVATAR_3 = "avatar3", "Avatar 3"
    AVATAR_5 = "avatar5", "Avatar 5"


class Language(models.TextChoices):
    FRENCH = "fr", "Français"
    ENGLISH = "en", "English"


class WritingStyle(models.TextChoices):
    STANDARD = "standard", "Standard"
    INCLUSIVE = "inclusive", "Inclusive"


class Diet(models.TextChoices):
    OMNIVORE = "omnivore", "Omnivore"
    FLEXITARIAN = "flexitarian", "Flexitarian"
    VEGETARIAN = "vegetarian", "Vegetarian"
    VEGAN = "vegan", "Vegan"
    PESCATARIAN = "pescatarian", "Pescatarian"
    OTHER = "other", "Other"


class Allergen(models.TextChoices):
    """The 14 allergens of the EU regulation 1169/2011, annex II, in its order."""

    GLUTEN = "gluten", "Cereals containing gluten"
    CRUSTACEANS = "crustaceans", "Crustaceans"
    EGGS = "eggs", "Eggs"
    FISH = "fish", "Fish"
    PEANUTS = "peanuts", "Peanuts"
    SOYBEANS = "soybeans", "Soybeans"
    MILK = "milk", "Milk"
    NUTS = "nuts", "Tree nuts"
    CELERY = "celery", "Celery"
    MUSTARD = "mustard", "Mustard"
    SESAME = "sesame", "Sesame"
    SULPHITES = "sulphites", "Sulphur dioxide and sulphites"
    LUPIN = "lupin", "Lupin"
    MOLLUSCS = "molluscs", "Molluscs"


class UserStatus(models.TextChoices):
    """What a user tells their flatmates about being reachable."""

    DO_NOT_DISTURB = "do_not_disturb", "Do not disturb"
    AWAY = "away", "Away"


# The optional profile data a user can hide from their flatmates: each one has
# a `<name>_hidden` flag.
HIDEABLE_PROFILE_FIELDS = ("gender", "pronouns", "diet", "allergens")

# The rows that link a user to the amounts of a budget: the field that holds the user,
# and the way to the budget. They outlive the account (`User.delete_account`).
AMOUNTS = {
    "expenses": ("user", "budget"),
    "expense_shares": ("user", "expense__budget"),
    "repayments_made": ("payer", "budget"),
    "repayments_received": ("receiver", "budget"),
}


class User(AbstractUser):
    """A person with an account, a member of one flat at most.

    In the optional fields, null means "not given" (or "no choice yet"): nothing is
    ever preselected, and emptying a field deletes the data.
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
    avatar = models.CharField(
        max_length=20, choices=Avatar.choices, default=Avatar.AVATAR_3
    )

    # Preferences. While they are null, the client follows the browser.
    language = models.CharField(
        max_length=8, choices=Language.choices, null=True, blank=True
    )
    writing_style = models.CharField(
        max_length=16, choices=WritingStyle.choices, null=True, blank=True
    )

    # Profile, read by the flatmates. Gender and pronouns are free texts on purpose.
    gender = models.CharField(max_length=50, null=True, blank=True)
    pronouns = models.CharField(max_length=50, null=True, blank=True)
    diet = models.CharField(max_length=16, choices=Diet.choices, null=True, blank=True)
    allergens = ArrayField(
        models.CharField(max_length=16, choices=Allergen.choices),
        default=list,
        blank=True,
    )
    # Hidden: kept, but not sent to the flatmates. Gender is hidden by default.
    gender_hidden = models.BooleanField(default=True)
    pronouns_hidden = models.BooleanField(default=False)
    diet_hidden = models.BooleanField(default=False)
    allergens_hidden = models.BooleanField(default=False)

    status = models.CharField(
        max_length=16, choices=UserStatus.choices, null=True, blank=True
    )
    # The last day away, with the status "away" only.
    away_until = models.DateField(null=True, blank=True)

    date_updated = models.DateTimeField(auto_now=True)

    # Stands for a deleted account in the budgets of one flat: nobody's, without any
    # personal data, and nobody can log in with it.
    is_placeholder = models.BooleanField(default=False, editable=False)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username"]

    @property
    def has_flat(self):
        return self.flat_share_id is not None

    @property
    def public_name(self):
        """The name the flatmates see, None once the account has been deleted."""
        return None if self.is_placeholder else self.username

    def has_amount_in(self, budget_id):
        """True when a budget names the user, who may have something to settle."""
        return any(
            getattr(self, rows).filter(**{budget: budget_id}).exists()
            for rows, (_, budget) in AMOUNTS.items()
        )

    @transaction.atomic
    def delete_account(self):
        """Delete the account, and its flat when nobody is left in it.

        The amounts stay, each flat with a placeholder of its own in the place of the
        person: the others can still settle. A new row rather than this one emptied: a
        field added later cannot be forgotten.
        """
        flat_share = self.flat_share
        flat_ids = set()
        for rows, (_, budget) in AMOUNTS.items():
            flats = getattr(self, rows).values_list(f"{budget}__flat_share", flat=True)
            flat_ids.update(flats)
        for flat_id in flat_ids:
            placeholder = User._create_placeholder()
            for rows, (field, budget) in AMOUNTS.items():
                in_flat = {f"{budget}__flat_share": flat_id}
                getattr(self, rows).filter(**in_flat).update(**{field: placeholder})
        self.delete()
        if flat_share is not None:
            flat_share.delete_if_empty()

    @classmethod
    def _create_placeholder(cls):
        name = f"deleted-{get_random_string(20)}"
        # `.invalid` is reserved: no such address can exist (RFC 2606).
        placeholder = cls(
            username=name,
            email=f"{name.lower()}@gobiloc.invalid",
            is_active=False,
            is_placeholder=True,
        )
        placeholder.set_unusable_password()
        placeholder.save()
        return placeholder

    @classmethod
    def delete_unused_placeholders(cls):
        unused = dict.fromkeys(AMOUNTS)
        cls.objects.filter(is_placeholder=True, **unused).delete()

    @property
    def status_has_ended(self):
        """True when the last day away is over, in the time zone of the server.

        The status then reads as "no status", without a scheduled task: the
        serializers leave it out, and the next update of the user deletes it.
        """
        return (
            self.status == UserStatus.AWAY
            and self.away_until is not None
            and self.away_until < timezone.localdate()
        )
