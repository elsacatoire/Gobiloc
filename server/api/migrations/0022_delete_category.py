from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("api", "0021_fill_todo_category"),
    ]

    operations = [
        migrations.RemoveField(
            model_name="todo",
            name="old_category",
        ),
        migrations.DeleteModel(
            name="Category",
        ),
    ]
