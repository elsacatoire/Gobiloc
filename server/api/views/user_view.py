from django.db import transaction
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from api.errors import Conflict
from api.models import User
from api.serializers.token_serializer import LoginTokenSerializer
from api.serializers.user_serializer import ChangePasswordSerializer, UserSerializer
from api.throttles import RegisterIPThrottle


class UserViewSet(ModelViewSet):
    serializer_class = UserSerializer

    def get_queryset(self):
        # A user reads and changes their own account only.
        return User.objects.filter(pk=self.request.user.pk)

    def get_permissions(self):
        if self.action == "create":
            return [AllowAny()]
        return super().get_permissions()

    def get_throttles(self):
        if self.action == "create":
            return [RegisterIPThrottle()]
        return super().get_throttles()

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        try:
            serializer.is_valid(raise_exception=True)
        except ValidationError as error:
            # A username or an email that is already taken is a conflict (409).
            codes = error.get_codes()
            if ["unique"] in (codes.get("username"), codes.get("email")):
                raise Conflict(error.detail) from error
            raise
        serializer.save()
        return Response({"user": serializer.data}, status=status.HTTP_201_CREATED)

    def perform_destroy(self, instance):
        """Delete the account, and its flat when nobody is left in it.

        The expenses it paid stay in the budget, without a payer.
        """
        flat_share = instance.flat_share
        with transaction.atomic():
            instance.delete()
            if flat_share is not None:
                flat_share.delete_if_empty()

    @action(detail=True, methods=["post"], url_path="change-password")
    def change_password(self, request, pk=None):
        """Change the password, which ends every session of the user.

        The answer holds the tokens of a new session, for the device that asked.
        """
        self.get_object()  # 404 for any id but the user's own
        serializer = ChangePasswordSerializer(
            data=request.data, context=self.get_serializer_context()
        )
        serializer.is_valid(raise_exception=True)
        refresh = LoginTokenSerializer.get_token(serializer.save())
        return Response({"access": str(refresh.access_token), "refresh": str(refresh)})
