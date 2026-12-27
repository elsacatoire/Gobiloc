# api/serializers/user_serializer.py

from django.contrib.auth.password_validation import validate_password
from django.core import exceptions
from rest_framework import serializers
from rest_framework.serializers import ModelSerializer

from api.errors import ErrorCode, password_errors
from api.models.user_model import User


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


class BasicUserSerializer(ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username"]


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
