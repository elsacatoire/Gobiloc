from decimal import Decimal

from rest_framework import serializers

from api.errors import ErrorCode
from api.models import Expense, User


def check_is_flatmate(serializer, user, code):
    """The user, who must be a member of the flat of the URL."""
    if user.flat_share_id != int(serializer.context["view"].kwargs["flat_pk"]):
        raise serializers.ValidationError(
            "This person is not a member of this flat.", code=code
        )
    return user


class ExpenseSerializer(serializers.ModelSerializer):
    # None once the account of the payer has been deleted.
    username = serializers.CharField(
        source="user.username", read_only=True, default=None
    )
    amount = serializers.DecimalField(
        max_digits=10, decimal_places=2, min_value=Decimal("0.01")
    )
    # The payer: a member of the flat, the logged-in user when left out.
    user = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all(), default=serializers.CurrentUserDefault()
    )
    # Members of the flat, all of them when left out. None for a deleted account.
    shared_by = serializers.ListField(
        child=serializers.IntegerField(), allow_empty=False, required=False
    )

    class Meta:
        model = Expense
        fields = [
            "id",
            "budget",
            "description",
            "amount",
            "user",
            "username",
            "shared_by",
            "date",
        ]
        # The budget comes from the URL, never from the request body.
        read_only_fields = ["budget"]

    def validate_user(self, user):
        return check_is_flatmate(self, user, ErrorCode.PAYER_NOT_IN_FLAT)

    def _flatmate_ids(self):
        flat_pk = self.context["view"].kwargs["flat_pk"]
        return set(User.objects.filter(flat_share=flat_pk).values_list("pk", flat=True))

    def validate_shared_by(self, user_ids):
        if not self._flatmate_ids().issuperset(user_ids):
            raise serializers.ValidationError(
                "Someone who shares this expense is not a member of this flat.",
                code=ErrorCode.SHARER_NOT_IN_FLAT,
            )
        return user_ids

    def create(self, validated_data):
        shared_by = validated_data.pop("shared_by", None) or self._flatmate_ids()
        expense = super().create(validated_data)
        expense.share_between(shared_by)
        return expense
