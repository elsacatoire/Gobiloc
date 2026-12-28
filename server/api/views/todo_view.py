from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet

from api.models.todo_model import Todo
from api.permissions import IsFlatMember
from api.serializers.todo_serializer import TodoSerializer


class TodoViewSet(ModelViewSet):
    serializer_class = TodoSerializer
    permission_classes = [IsAuthenticated, IsFlatMember]

    def get_queryset(self):
        return Todo.objects.filter(
            flat_share_id=self.kwargs["flat_pk"]
        ).prefetch_related("tasks")

    def perform_create(self, serializer):
        # IsFlatMember has checked that flat_pk is the id of the user's flat.
        serializer.save(flat_share_id=int(self.kwargs["flat_pk"]))
