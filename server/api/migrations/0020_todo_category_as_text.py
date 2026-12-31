from django.db import migrations, models


class Migration(migrations.Migration):
    """The category of a list becomes one of a closed list, in three steps: this
    one adds the new column, 0021 fills it, 0022 drops the old one."""

    dependencies = [
        ("api", "0019_consistent_names"),
    ]

    operations = [
        migrations.RenameField(
            model_name="todo",
            old_name="category",
            new_name="old_category",
        ),
        migrations.AddField(
            model_name="todo",
            name="category",
            field=models.CharField(
                choices=[
                    ("grocery", "Groceries"),
                    ("cleaning", "Cleaning"),
                    ("shopping", "Shopping"),
                    ("tasklist", "To do"),
                    ("other", "Other"),
                ],
                default="other",
                max_length=20,
            ),
        ),
    ]
