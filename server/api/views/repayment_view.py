from rest_framework.mixins import CreateModelMixin, DestroyModelMixin
from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import GenericViewSet

from api.mixins.budget_item_mixin import BudgetItemMixin
from api.models import Repayment
from api.permissions import IsFlatMember
from api.serializers.repayment_serializer import RepaymentSerializer


class RepaymentViewSet(
    BudgetItemMixin, CreateModelMixin, DestroyModelMixin, GenericViewSet
):
    """Any member of the flat records and deletes them, like the expenses."""

    queryset = Repayment.objects.all()
    serializer_class = RepaymentSerializer
    permission_classes = [IsAuthenticated, IsFlatMember]
