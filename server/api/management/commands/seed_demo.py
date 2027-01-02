"""Create demo data for local development: 2 flats, 4 accounts.

    python manage.py seed_demo --password <password>
    DEMO_PASSWORD=<password> python manage.py seed_demo

Safe to run again: what exists is reused, nothing is duplicated.
"""

import os
from datetime import UTC, datetime, timedelta
from decimal import Decimal

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from api.management.debug_guard import require_debug
from api.models import Budget, Document, Expense, FlatShare, Repayment, Task, Todo, User

PASSWORD_ENV = "DEMO_PASSWORD"

FLATS = [
    {"name": "Demo flat A", "description": "Two flatmates, a checklist and a budget."},
    {"name": "Demo flat B", "description": "One flatmate, to test access rules."},
]

# (username, email, first name, last name, index of the flat in FLATS). Dave has
# no flat: the home page of a new account, for the screenshots of `e2e/`.
USERS = [
    ("demo-alice", "alice@demo.gobiloc.test", "Alice", "Demo", 0),
    ("demo-bob", "bob@demo.gobiloc.test", "Bob", "Demo", 0),
    ("demo-carol", "carol@demo.gobiloc.test", "Carol", "Demo", 1),
    ("demo-dave", "dave@demo.gobiloc.test", "Dave", "Demo", None),
]

# Optional profile data of the demo accounts, set when the account is created
# (a later run keeps what was changed by hand): pronouns, a diet, allergens,
# a hidden item (the diet of Bob, and every gender, hidden by default) and a
# status (Bob is away for a week from the day of the seed).
AWAY_DAYS = 7
PROFILES = {
    "demo-alice": {
        "gender": "Woman",
        "pronouns": "she/her",
        "diet": "vegetarian",
        "allergens": ["peanuts"],
    },
    "demo-bob": {
        "gender": "Man",
        "gender_hidden": False,
        "pronouns": "he/him",
        "diet": "omnivore",
        "diet_hidden": True,
        "status": "away",
    },
    "demo-carol": {
        "pronouns": "they/them",
        "diet": "vegan",
        "allergens": ["gluten", "milk"],
        "status": "do_not_disturb",
    },
}

TODO_NAME = "Demo checklist"
# The content of each task, and whether it is done.
TASKS = [
    ("Buy washing-up liquid", True),
    ("Take the bins out", False),
    ("Book the boiler check", False),
]

BUDGET_NAME = "Demo budget"
BUDGET_CURRENCY = "EUR"
# The description, the amount, the username of the payer and the date.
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

# What Bob gave back to Alice, part of what he owes.
REPAYMENT_AMOUNT = Decimal("10.00")
REPAYMENT_DATE = datetime(2026, 12, 10, 12, 0, tzinfo=UTC)

# Links to documents kept elsewhere: (title, category, url, note, username).
# `.test` never resolves: the links show the page, they open nothing.
DOCUMENTS = [
    (
        "Lease",
        "lease",
        "https://drive.demo.gobiloc.test/flat-a/lease.pdf",
        "Signed by both flatmates.",
        "demo-alice",
    ),
    (
        "Inventory at move-in",
        "inventory",
        "https://drive.demo.gobiloc.test/flat-a/inventory.pdf",
        "",
        "demo-alice",
    ),
    (
        "Home insurance certificate",
        "insurance",
        "https://drive.demo.gobiloc.test/flat-a/insurance.pdf",
        "To renew each September.",
        "demo-bob",
    ),
    (
        "Internet bills",
        "bill",
        "https://drive.demo.gobiloc.test/flat-a/bills/internet/",
        "",
        "demo-bob",
    ),
]


def first_or_create(model, defaults=None, **lookup):
    """Like get_or_create, but tolerant of rows that already exist twice."""
    found = model.objects.filter(**lookup).order_by("pk").first()
    if found is not None:
        return found, False
    return model.objects.create(**lookup, **(defaults or {})), True


class Command(BaseCommand):
    help = "Create demo data for local development (2 flats, 4 accounts)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--password",
            help=f"Password of the demo accounts (default: ${PASSWORD_ENV}).",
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
                    for field, value in PROFILES.get(username, {}).items():
                        setattr(user, field, value)
                    if user.status == "away":
                        user.away_until = timezone.localdate() + timedelta(
                            days=AWAY_DAYS
                        )
                user.first_name = first_name
                user.last_name = last_name
                user.flat_share = None if flat_index is None else flats[flat_index]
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
                expense, new = first_or_create(
                    Expense,
                    budget=budget,
                    description=description,
                    defaults={
                        "amount": amount,
                        "user": users[username],
                        "date": date,
                    },
                )
                if new:
                    expense.share_between(user.pk for user in flats[0].users.all())
                created += new

            _, new = first_or_create(
                Repayment,
                budget=budget,
                payer=users["demo-bob"],
                receiver=users["demo-alice"],
                defaults={"amount": REPAYMENT_AMOUNT, "date": REPAYMENT_DATE},
            )
            created += new

            for title, category, url, note, username in DOCUMENTS:
                _, new = first_or_create(
                    Document,
                    flat_share=flats[0],
                    title=title,
                    defaults={
                        "category": category,
                        "url": url,
                        "note": note,
                        "added_by": users[username],
                    },
                )
                created += new

        self.stdout.write(self.style.SUCCESS(f"Demo data ready ({created} created)."))
        for username, email, _first, _last, flat_index in USERS:
            if flat_index is None:
                self.stdout.write(f"  {email}  ({username}, no flat)")
                continue
            flat = flats[flat_index]
            self.stdout.write(
                f"  {email}  ({username}, {flat.name}, flat id {flat.pk})"
            )
        self.stdout.write("Log in with one of these emails and the password you gave.")
