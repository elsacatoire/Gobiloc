from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView

from api.throttles import LoginAccountThrottle, LoginIPThrottle


# To custom the JWT user data encrypted.
# To see it copy/paste the token in https://jwt.io/
class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        # Emails are stored in lower case: compare the login the same way.
        attrs[self.username_field] = attrs[self.username_field].strip().lower()
        return super().validate(attrs)

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)

        # Add custom claims
        token["username"] = user.username
        token["avatar"] = user.avatar
        token["flat_id"] = (
            getattr(user, "flat_share", None).id if user.flat_share else None
        )

        return token


class MyTokenObtainPairView(TokenObtainPairView):
    serializer_class = MyTokenObtainPairSerializer
    throttle_classes = [LoginIPThrottle, LoginAccountThrottle]
