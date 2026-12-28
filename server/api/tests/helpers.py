"""Helpers shared by the tests: factories for the data, readers for the errors.

A test builds its users, flats, budgets and checklists with the `make_*`
factories below, not with a helper of its own.
"""

from api.models import Budget, FlatShare, Todo, User

# The password of the users made by `make_user`.
PASSWORD = "password"


def validation_error(*errors):
    """The body of a validation error, from `(field, code, detail)` triples."""
    return {
        "code": "validation_error",
        "detail": "Invalid input.",
        "errors": [
            {"field": field, "code": code, "detail": detail}
            for field, code, detail in errors
        ],
    }


def field_codes(response):
    """The `(field, code)` pairs of the errors of a response."""
    return [(error["field"], error["code"]) for error in response.data["errors"]]


def make_flat(name="Flat A", **fields):
    """A flat."""
    return FlatShare.objects.create(name=name, **fields)


def make_user(name, flat=None, password=PASSWORD, **fields):
    """A user `<name>@test.com`, member of `flat` when one is given."""
    fields.setdefault("email", f"{name}@test.com")
    return User.objects.create_user(
        username=name, password=password, flat_share=flat, **fields
    )


def make_budget(flat, name="Common", **fields):
    """A budget of `flat`."""
    return Budget.objects.create(name=name, flat_share=flat, **fields)


def make_todo(flat, name="Groceries", **fields):
    """A checklist of `flat`."""
    return Todo.objects.create(name=name, flat_share=flat, **fields)
