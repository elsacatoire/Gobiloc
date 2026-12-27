"""Helpers shared by the tests."""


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
