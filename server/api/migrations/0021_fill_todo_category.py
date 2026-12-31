from django.db import migrations

# The client gave each row its name by its id, never by the name of the row.
CATEGORY_BY_ID = {1: "grocery", 2: "cleaning", 3: "shopping", 4: "tasklist"}


def fill_category(apps, schema_editor):
    Todo = apps.get_model("api", "Todo")
    for old_id, category in CATEGORY_BY_ID.items():
        Todo.objects.filter(old_category_id=old_id).update(category=category)


class Migration(migrations.Migration):
    dependencies = [
        ("api", "0020_todo_category_as_text"),
    ]

    operations = [
        # Going back leaves the lists without a category: 0022 deleted the rows.
        migrations.RunPython(fill_category, migrations.RunPython.noop),
    ]
