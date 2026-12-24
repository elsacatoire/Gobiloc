# api/serializers/expense_serializer.py
from rest_framework import serializers

from api.models.expense_model import Expense


class ExpenseSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = Expense
        fields = ["id", "budget", "description", "amount", "user", "username", "date"]
        # The budget comes from the URL, never from the request body.
        read_only_fields = ["budget"]
