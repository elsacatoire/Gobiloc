from rest_framework_simplejwt.views import TokenObtainPairView

from api.serializers.token_serializer import LoginTokenSerializer
from api.throttles import LoginAccountThrottle, LoginIPThrottle


class LoginView(TokenObtainPairView):
    serializer_class = LoginTokenSerializer
    throttle_classes = [LoginIPThrottle, LoginAccountThrottle]
