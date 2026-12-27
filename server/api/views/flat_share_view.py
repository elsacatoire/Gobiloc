# api/views/flat_share_view.py
# Controller
from decimal import Decimal

from django.db import transaction
from django.db.models import DecimalField, Q, Sum, Value
from django.db.models.functions import Coalesce
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.mixins import CreateModelMixin, RetrieveModelMixin, UpdateModelMixin
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from api.currencies import DEFAULT_CURRENCY
from api.errors import ErrorCode
from api.models.budget_model import DEFAULT_BUDGET_NAME, Budget
from api.models.flat_share_model import FlatShare
from api.serializers.flat_share_serializer import FlatSerializer
from api.serializers.user_expense_serializer import UserExpensesSerializer


def delete_flat_if_empty(flat_share):
    """Delete a flat that has no member left, with its lists and budgets."""
    if not flat_share.users.exists():
        flat_share.delete()


class FlatShareViewSet(
    GenericViewSet, CreateModelMixin, RetrieveModelMixin, UpdateModelMixin
):
    serializer_class = FlatSerializer

    def create(self, request, *args, **kwargs):
        has_already_a_flat = FlatShare.objects.filter(users=self.request.user).exists()

        if has_already_a_flat:
            raise ValidationError(
                "User is already in a flat.", code=ErrorCode.ALREADY_IN_FLAT
            )

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # The currency is the one of the budget, not a field of the flat.
        currency = serializer.validated_data.pop("currency", DEFAULT_CURRENCY)

        with transaction.atomic():
            flat_share = serializer.save()
            # Every flat has one budget: the client has no screen to create it.
            Budget.objects.create(
                name=DEFAULT_BUDGET_NAME, flat_share=flat_share, currency=currency
            )
            self.request.user.flat_share = flat_share
            self.request.user.save()
        headers = self.get_success_headers(serializer.data)

        return Response(
            serializer.data, status=status.HTTP_201_CREATED, headers=headers
        )

    def get_queryset(self):
        return FlatShare.objects.filter(users=self.request.user)

    def perform_update(self, serializer):
        if self.request.user not in self.get_object().users.all():
            raise PermissionDenied(
                "Only users in the flat can update it.",
                code=ErrorCode.NOT_FLAT_MEMBER,
            )

        return super().perform_update(serializer)

    @action(detail=True, methods=["post"])
    def leave(self, request, pk=None):
        """
        The logged-in user leaves the flat. Their expenses stay in the budget.
        The flat is deleted when its last member leaves.
        """
        flat_share = self.get_object()  # 404 unless the user is a member
        with transaction.atomic():
            request.user.flat_share = None
            request.user.save(update_fields=["flat_share"])
            # A code sent by someone who left must not let anyone in.
            request.user.sent_invitations.filter(flat_share=flat_share).delete()
            delete_flat_if_empty(flat_share)
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["get"])
    def users_with_expenses(self, request, pk=None):
        flat_share = self.get_object()
        # One query. Only the expenses of this flat's budgets count: a user may
        # have expenses in a flat they left. ("users" is the reverse name of
        # Expense.user.)
        users = flat_share.users.annotate(
            total_expenses=Coalesce(
                Sum("users__amount", filter=Q(users__budget__flat_share=flat_share)),
                Value(Decimal("0.00")),
                output_field=DecimalField(max_digits=12, decimal_places=2),
            )
        ).order_by("id")

        user_expenses = UserExpensesSerializer(users, many=True).data
        return Response(user_expenses, status=status.HTTP_200_OK)
