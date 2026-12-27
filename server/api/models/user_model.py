# api/models/user_model.py

from django.contrib.auth.models import AbstractUser
from django.db import models

# The avatars a user can pick: file names, without extension, of the client.
AVATAR_CHOICES = [("avatar3", "Avatar 3"), ("avatar5", "Avatar 5")]

# The languages of the interface: the locales of the client (client/i18n/config.ts).
LANGUAGE_CHOICES = [("fr", "Français"), ("en", "English")]

# The writing styles of the interface (client/i18n/config.ts).
WRITING_STYLE_CHOICES = [("standard", "Standard"), ("inclusive", "Inclusive")]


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
    date_updated = models.DateTimeField(auto_now=True)
    # password and username already exists in AbstractUser
    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username"]
