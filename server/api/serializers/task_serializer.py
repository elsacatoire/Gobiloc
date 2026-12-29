from rest_framework.serializers import (
    IntegerField,
    ListField,
    ModelSerializer,
    Serializer,
)

from api.models import Task


class TaskSerializer(ModelSerializer):
    class Meta:
        model = Task
        fields = ["id", "todo", "content", "done"]
        # The list comes from the URL, never from the request body.
        read_only_fields = ["todo"]


class TaskIdsSerializer(Serializer):
    """The tasks of one list to delete together."""

    ids = ListField(child=IntegerField(), allow_empty=False, max_length=500)
