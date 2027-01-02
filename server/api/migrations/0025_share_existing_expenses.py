from django.db import migrations


def share_between_members(apps, schema_editor):
    """The old expenses do not say who shared them: the members of today do."""
    Expense = apps.get_model("api", "Expense")
    ExpenseShare = apps.get_model("api", "ExpenseShare")
    User = apps.get_model("api", "User")
    members = {}
    for flat_id, user_id in (
        User.objects.filter(flat_share__isnull=False)
        .order_by("pk")
        .values_list("flat_share", "pk")
    ):
        members.setdefault(flat_id, []).append(user_id)
    ExpenseShare.objects.bulk_create(
        (
            ExpenseShare(expense_id=expense_id, user_id=user_id)
            for expense_id, flat_id in Expense.objects.order_by("pk").values_list(
                "pk", "budget__flat_share"
            )
            for user_id in members.get(flat_id, [])
        ),
        batch_size=1000,
    )


class Migration(migrations.Migration):
    dependencies = [
        ("api", "0024_expense_share"),
    ]

    operations = [
        # Going back, 0024 deletes the table.
        migrations.RunPython(share_between_members, migrations.RunPython.noop),
    ]
