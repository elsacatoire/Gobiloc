from django.shortcuts import get_object_or_404
from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet

from api.mixins.check_empty_patch_mixin import CheckEmptyPatchMixin
from api.models.task_model import Task
from api.models.todo_model import Todo
from api.permissions import IsFlatMember
from api.serializers.task_serializer import TaskSerializer


class TaskViewSet(CheckEmptyPatchMixin, ModelViewSet):
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated, IsFlatMember]

    def get_todo(self):
        """The list named in the URL, which must belong to the flat of the URL."""
        return get_object_or_404(
            Todo, pk=self.kwargs["todo_pk"], flat_share_id=self.kwargs["flat_pk"]
        )

    def get_queryset(self):
        return Task.objects.filter(todo=self.get_todo())

    def perform_create(self, serializer):
        serializer.save(todo=self.get_todo())
