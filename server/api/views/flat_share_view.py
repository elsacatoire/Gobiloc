from django.db import transaction
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.mixins import CreateModelMixin, RetrieveModelMixin, UpdateModelMixin
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from api.errors import ErrorCode
from api.models import FlatShare
from api.serializers.flat_share_serializer import FlatSerializer
from api.serializers.user_expense_serializer import (
    UserExpensesSerializer,
    users_with_totals,
)


class FlatShareViewSet(
    CreateModelMixin, RetrieveModelMixin, UpdateModelMixin, GenericViewSet
):
    serializer_class = FlatSerializer

    def get_queryset(self):
        return FlatShare.objects.filter(users=self.request.user)

    def create(self, request, *args, **kwargs):
        if request.user.has_flat:
            raise ValidationError(
                "User is already in a flat.", code=ErrorCode.ALREADY_IN_FLAT
            )
        return super().create(request, *args, **kwargs)

    @transaction.atomic
    def perform_create(self, serializer):
        user = self.request.user
        user.flat_share = serializer.save()
        user.save(update_fields=["flat_share"])

    @action(detail=True, methods=["post"])
    def leave(self, request, pk=None):
        """The logged-in user leaves the flat; the last one out deletes it.

        Their expenses stay in the budget.
        """
        flat_share = self.get_object()  # 404 unless the user is a member
        with transaction.atomic():
            request.user.flat_share = None
            request.user.save(update_fields=["flat_share"])
            # A code sent by someone who left must not let anyone in.
            request.user.sent_invitations.filter(flat_share=flat_share).delete()
            flat_share.delete_if_empty()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["get"])
    def users_with_expenses(self, request, pk=None):
        """What each member of the flat paid in the main budget."""
        flat_share = self.get_object()
        main_budget = flat_share.budgets.order_by("id").values("pk")[:1]
        users = users_with_totals(flat_share, main_budget)
        return Response(UserExpensesSerializer(users, many=True).data)
