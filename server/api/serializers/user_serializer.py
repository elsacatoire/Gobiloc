# api/serializers/user_serializer.py

from django.contrib.auth.password_validation import validate_password
from django.core import exceptions
from rest_framework import serializers
from rest_framework.serializers import ModelSerializer

from api.errors import ErrorCode, password_errors
from api.models.user_model import HIDEABLE_PROFILE_FIELDS, STATUS_AWAY, User

# Optional texts: an empty one is stored as "not given" (null).
OPTIONAL_TEXT_FIELDS = ("gender", "pronouns")


class UserSerializer(ModelSerializer):
    class Meta:
        model = User
        fields = (
            "username",
            "email",
            "password",
            "date_joined",
            "flat_share_id",
            "avatar",
            "language",
            "writing_style",
            "gender",
            "gender_hidden",
            "pronouns",
            "pronouns_hidden",
            "diet",
            "diet_hidden",
            "status",
            "away_until",
        )
        extra_kwargs = {
            "password": {"write_only": True},
            "date_joined": {"read_only": True},
            "flat_share_id": {"read_only": True},
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # The password is set at registration only; an update never carries it.
        if self.instance is not None:
            self.fields["password"].required = False

    def to_internal_value(self, data):
        # Emails are stored and compared in lower case, on registration and update.
        if isinstance(data.get("email"), str):
            data = data.copy()
            data["email"] = data["email"].strip().lower()
        return super().to_internal_value(data)

    def validate(self, attrs):
        if self.instance is not None and "password" in attrs:
            raise serializers.ValidationError(
                {"password": "Use the change-password route to change a password."},
                code=ErrorCode.PASSWORD_CHANGE_NOT_ALLOWED,
            )
        for field in OPTIONAL_TEXT_FIELDS:
            if attrs.get(field) == "":
                attrs[field] = None
        # A return date belongs to the status "away": it goes with it.
        status = attrs.get("status", getattr(self.instance, "status", None))
        if status != STATUS_AWAY:
            attrs["away_until"] = None
        return attrs

    def create(self, validated_data):
        """
        Stronger criteria for password validation
        """
        # Set register time and updatetime (?)
        user = User(**validated_data)
        try:
            validate_password(validated_data["password"], user=user)

        except exceptions.ValidationError as e:
            raise serializers.ValidationError({"password": password_errors(e)}) from e

        user.set_password(validated_data["password"])
        user.save()
        return user


class FlatmateSerializer(ModelSerializer):
    """What the members of a flat read about each other: the public profile.

    Never the e-mail nor the preferences. The optional data (gender, pronouns,
    diet) is left out when the user hides it or has not given it; the status
    and the return date are left out when there is none.
    """

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "gender",
            "pronouns",
            "diet",
            "status",
            "away_until",
        ]
        read_only_fields = fields

    def to_representation(self, instance):
        data = super().to_representation(instance)
        for field in HIDEABLE_PROFILE_FIELDS:
            if getattr(instance, f"{field}_hidden"):
                data.pop(field)
        optional = (*HIDEABLE_PROFILE_FIELDS, "status", "away_until")
        return {
            key: value
            for key, value in data.items()
            if key not in optional or value not in (None, "")
        }


class ChangePasswordSerializer(serializers.Serializer):
    """Change the password of the logged-in user, who must give the current one."""

    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True)

    def validate_current_password(self, value):
        if not self.context["request"].user.check_password(value):
            raise serializers.ValidationError(
                "The current password is wrong.",
                code=ErrorCode.CURRENT_PASSWORD_WRONG,
            )
        return value

    def validate_new_password(self, value):
        try:
            validate_password(value, user=self.context["request"].user)
        except exceptions.ValidationError as e:
            raise serializers.ValidationError(password_errors(e)) from e
        return value

    def save(self, **kwargs):
        user = self.context["request"].user
        user.set_password(self.validated_data["new_password"])
        user.save()
        return user
