# api/views/user_view.py

from django.db import transaction
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.exceptions import NotAuthenticated, ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from api.errors import Conflict
from api.models import User
from api.serializers.user_serializer import ChangePasswordSerializer, UserSerializer
from api.throttles import RegisterIPThrottle
from api.views.flat_share_view import delete_flat_if_empty


class UserViewSet(ModelViewSet):
    serializer_class = UserSerializer

    def get_queryset(self):
        user = self.request.user
        if user.is_authenticated:
            return User.objects.filter(id=user.id)
        else:
            raise NotAuthenticated()

    def get_permissions(self):
        """
        Custom permissions for different actions.
        """
        if self.action == "create":
            # Allow anyone to register (no authentication required)
            return [AllowAny()]
        # For all other actions, apply default permissions (IsAuthenticated)
        return super().get_permissions()

    def get_throttles(self):
        if self.action == "create":
            return [RegisterIPThrottle()]
        return super().get_throttles()

    def create(self, request, **kwargs):
        """
        Register a user into the app
        """
        serializer = UserSerializer(data=request.data)

        try:
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response({"user": serializer.data}, status=status.HTTP_201_CREATED)

        except ValidationError as e:
            # A username or an email that is already taken is a conflict (409).
            codes = e.get_codes()
            if ["unique"] in (codes.get("username"), codes.get("email")):
                raise Conflict(e.detail) from e
            raise

    def perform_destroy(self, instance):
        """
        Delete the account. The expenses it paid stay in the budget of the flat,
        without a payer; a flat left with no member is deleted.
        """
        flat_share = instance.flat_share
        with transaction.atomic():
            instance.delete()
            if flat_share is not None:
                delete_flat_if_empty(flat_share)

    @action(detail=True, methods=["post"], url_path="change-password")
    def change_password(self, request, pk=None):
        """
        Change the password of the logged-in user: the current password is
        required, the new one is validated and hashed.
        """
        self.get_object()  # 404 for any id but the user's own
        serializer = ChangePasswordSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(status=status.HTTP_204_NO_CONTENT)
