"""Create demo data for local development: 2 flats, 3 accounts.

    python manage.py seed_demo --password <password>
    DEMO_PASSWORD=<password> python manage.py seed_demo

Safe to run again: what exists is reused, nothing is duplicated.
"""

import os
from datetime import UTC, datetime
from decimal import Decimal

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from api.management.debug_guard import require_debug
from api.models import Budget, Expense, FlatShare, Task, Todo, User

PASSWORD_ENV = "DEMO_PASSWORD"

FLATS = [
    {"name": "Demo flat A", "description": "Two flatmates, a checklist and a budget."},
    {"name": "Demo flat B", "description": "One flatmate, to test access rules."},
]

# (username, email, first name, last name, index of the flat in FLATS)
USERS = [
    ("demo-alice", "alice@demo.gobiloc.test", "Alice", "Demo", 0),
    ("demo-bob", "bob@demo.gobiloc.test", "Bob", "Demo", 0),
    ("demo-carol", "carol@demo.gobiloc.test", "Carol", "Demo", 1),
]

TODO_NAME = "Demo checklist"
# (content, done)
TASKS = [
    ("Buy washing-up liquid", True),
    ("Take the bins out", False),
    ("Book the boiler check", False),
]

BUDGET_NAME = "Demo budget"
BUDGET_CURRENCY = "EUR"
# (description, amount, username, date)
EXPENSES = [
    (
        "Groceries",
        Decimal("42.50"),
        "demo-alice",
        datetime(2026, 12, 1, 18, 0, tzinfo=UTC),
    ),
    ("Internet", Decimal("29.99"), "demo-bob", datetime(2026, 12, 5, 9, 0, tzinfo=UTC)),
    (
        "Cleaning",
        Decimal("12.00"),
        "demo-alice",
        datetime(2026, 12, 9, 12, 0, tzinfo=UTC),
    ),
]


def first_or_create(model, defaults=None, **lookup):
    """Like get_or_create, but tolerant of rows that already exist twice."""
    found = model.objects.filter(**lookup).order_by("pk").first()
    if found is not None:
        return found, False
    return model.objects.create(**lookup, **(defaults or {})), True


class Command(BaseCommand):
    help = "Create demo data for local development (2 flats, 3 accounts)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--password",
            help=f"Password of the 3 demo accounts (default: ${PASSWORD_ENV}).",
        )

    def handle(self, *args, **options):
        require_debug("seed_demo")

        password = options.get("password") or os.environ.get(PASSWORD_ENV)
        if not password:
            raise CommandError(
                "No password for the demo accounts: pass --password or set "
                f"{PASSWORD_ENV}."
            )
        try:
            validate_password(password)
        except ValidationError as error:
            raise CommandError(
                "The demo password is refused: " + " ".join(error.messages)
            ) from error

        created = 0
        with transaction.atomic():
            flats = []
            for data in FLATS:
                flat, new = first_or_create(
                    FlatShare,
                    name=data["name"],
                    defaults={"description": data["description"]},
                )
                flats.append(flat)
                created += new

            users = {}
            for username, email, first_name, last_name, flat_index in USERS:
                user = User.objects.filter(email=email).first()
                if user is None:
                    user = User(username=username, email=email)
                    created += 1
                user.first_name = first_name
                user.last_name = last_name
                user.flat_share = flats[flat_index]
                user.set_password(password)
                user.save()
                users[username] = user

            todo, new = first_or_create(Todo, flat_share=flats[0], name=TODO_NAME)
            created += new
            for content, done in TASKS:
                _, new = first_or_create(
                    Task, todo=todo, content=content, defaults={"done": done}
                )
                created += new

            budget, new = first_or_create(
                Budget,
                flat_share=flats[0],
                name=BUDGET_NAME,
                defaults={"currency": BUDGET_CURRENCY},
            )
            created += new
            for description, amount, username, date in EXPENSES:
                _, new = first_or_create(
                    Expense,
                    budget=budget,
                    description=description,
                    defaults={
                        "amount": amount,
                        "user": users[username],
                        "date": date,
                    },
                )
                created += new

        self.stdout.write(self.style.SUCCESS(f"Demo data ready ({created} created)."))
        for username, email, _first, _last, flat_index in USERS:
            flat = flats[flat_index]
            self.stdout.write(
                f"  {email}  ({username}, {flat.name}, flat id {flat.pk})"
            )
        self.stdout.write("Log in with one of these emails and the password you gave.")
