from rest_framework.exceptions import NotFound
from rest_framework.permissions import BasePermission

from api.models.flat_share_model import FlatShare


class IsFlatMember(BasePermission):
    """Allow only the members of the flat named in the URL (`/flat/<flat_pk>/...`).

    Checked before every action, writes included: a check written in
    `get_queryset` is not enough, because DRF does not call it on `create`.
    """

    message = "You are not a member of this flat."

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False

        flat_pk = str(view.kwargs.get("flat_pk", ""))
        if not flat_pk.isdigit() or not FlatShare.objects.filter(pk=flat_pk).exists():
            raise NotFound("No flat share with this ID.")

        return user.flat_share_id == int(flat_pk)
