from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet

from api.models.document_model import Document
from api.permissions import IsFlatMember
from api.serializers.document_serializer import DocumentSerializer


class DocumentViewSet(ModelViewSet):
    """The links to the documents of a flat. Any member reads and writes them."""

    serializer_class = DocumentSerializer
    permission_classes = [IsAuthenticated, IsFlatMember]

    def get_queryset(self):
        return Document.objects.filter(
            flat_share_id=self.kwargs["flat_pk"]
        ).select_related("added_by")

    def perform_create(self, serializer):
        # IsFlatMember has checked that flat_pk is the id of the user's flat.
        serializer.save(
            flat_share_id=int(self.kwargs["flat_pk"]), added_by=self.request.user
        )
