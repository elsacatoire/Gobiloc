from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.serializers import (
    TokenObtainPairSerializer,
    TokenRefreshSerializer,
)
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.utils import get_md5_hash_password

from api.models import User


class LoginTokenSerializer(TokenObtainPairSerializer):
    """The tokens of a login. The access token also says who the user is."""

    def validate(self, attrs):
        # Emails are stored in lower case: compare the login the same way.
        attrs[self.username_field] = attrs[self.username_field].strip().lower()
        return super().validate(attrs)

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["username"] = user.username
        token["avatar"] = user.avatar
        token["flat_id"] = user.flat_share_id
        return token


class RenewTokenSerializer(TokenRefreshSerializer):
    """Refuses to renew a session opened with an older password.

    simplejwt 5.5.1 checks the password on access tokens only. Its next version
    checks it here too: this class can go then.
    """

    def validate(self, attrs):
        token = self.token_class(attrs["refresh"])
        user = User.objects.filter(pk=token.get(api_settings.USER_ID_CLAIM)).first()
        digest = token.get(api_settings.REVOKE_TOKEN_CLAIM)
        if user is None or digest != get_md5_hash_password(user.password):
            raise TokenError("The account is gone or its password has changed.")
        return super().validate(attrs)
