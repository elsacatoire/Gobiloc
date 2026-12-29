from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from api.mixins.check_empty_patch_mixin import CheckEmptyPatchMixin
from api.models import Task, Todo
from api.permissions import IsFlatMember
from api.serializers.task_serializer import TaskIdsSerializer, TaskSerializer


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

    @action(detail=False, methods=["post"], url_path="delete-many")
    def delete_many(self, request, **kwargs):
        """Delete several tasks of the list at once: all of them, or none.

        A task that is not there any more is not an error: a flatmate may have
        deleted it a moment before.
        """
        serializer = TaskIdsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.get_queryset().filter(pk__in=serializer.validated_data["ids"]).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
