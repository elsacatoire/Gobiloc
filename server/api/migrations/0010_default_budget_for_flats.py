from django.db import migrations

DEFAULT_BUDGET_NAME = "Budget commun"


def add_missing_budgets(apps, schema_editor):
    FlatShare = apps.get_model("api", "FlatShare")
    Budget = apps.get_model("api", "Budget")
    for flat in FlatShare.objects.filter(budgets__isnull=True):
        Budget.objects.create(name=DEFAULT_BUDGET_NAME, flat_share=flat)


class Migration(migrations.Migration):
    dependencies = [
        ("api", "0009_alter_expense_date"),
    ]

    operations = [
        # Going back keeps the budgets: they may hold expenses by then.
        migrations.RunPython(add_missing_budgets, migrations.RunPython.noop),
    ]
