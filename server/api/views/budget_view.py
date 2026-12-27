from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet

from api.models.budget_model import Budget
from api.permissions import IsFlatMember
from api.serializers.budget_serializer import BudgetSerializer


class BudgetViewSet(ModelViewSet):
    serializer_class = BudgetSerializer
    permission_classes = [IsAuthenticated, IsFlatMember]

    def get_queryset(self):
        return Budget.objects.filter(flat_share_id=self.kwargs["flat_pk"])

    def perform_create(self, serializer):
        # IsFlatMember has checked that flat_pk is the id of the user's flat.
        serializer.save(flat_share_id=int(self.kwargs["flat_pk"]))
