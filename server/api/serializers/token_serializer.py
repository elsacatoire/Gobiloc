from rest_framework_simplejwt.serializers import TokenObtainPairSerializer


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
