"""The error codes of the API, and the handler that gives every error one shape.

Every error answer looks like this:

    {
        "code": "validation_error",
        "detail": "Invalid input.",
        "errors": [
            {"field": "email", "code": "email_taken", "detail": "..."}
        ]
    }

`code` is the contract with the client, which translates it: lower snake case,
never renamed once released. `detail` is an English sentence for developers and
logs; the client never shows it. `errors` lists the reasons of a refused input
(`field` is null when the reason is not about one field); it is empty for the
other kinds of error.

A code that is not in `ErrorCode` never leaves the API: the handler replaces it
with the generic code of its kind. To add a code: add it here, document it in
`docs/api.md`, run `make error-codes` (it writes `api/error_codes.json`, the
list the client tests read), give it a text in `client/api/apiError.ts`, and
raise the error with `code=ErrorCode.<NAME>`. Tests fail on a missed step.
"""

from enum import StrEnum

from django.core.exceptions import PermissionDenied as DjangoPermissionDenied
from django.http import Http404, JsonResponse
from django.views import defaults
from rest_framework import exceptions, status
from rest_framework.response import Response
from rest_framework.views import set_rollback


class ErrorCode(StrEnum):
    # --- Kinds of error: the top-level `code` ---
    VALIDATION_ERROR = "validation_error"
    PARSE_ERROR = "parse_error"
    NOT_AUTHENTICATED = "not_authenticated"
    AUTHENTICATION_FAILED = "authentication_failed"
    TOKEN_NOT_VALID = "token_not_valid"
    NO_ACTIVE_ACCOUNT = "no_active_account"
    PERMISSION_DENIED = "permission_denied"
    NOT_FLAT_MEMBER = "not_flat_member"
    NOT_FOUND = "not_found"
    FLAT_NOT_FOUND = "flat_not_found"
    METHOD_NOT_ALLOWED = "method_not_allowed"
    NOT_ACCEPTABLE = "not_acceptable"
    UNSUPPORTED_MEDIA_TYPE = "unsupported_media_type"
    THROTTLED = "throttled"
    SUGGESTION_LIMIT_REACHED = "suggestion_limit_reached"
    SERVER_ERROR = "server_error"

    # --- Reasons of a validation error: `errors[].code` ---
    # Any field.
    REQUIRED = "required"
    BLANK = "blank"
    NULL = "null"
    INVALID = "invalid"
    MAX_LENGTH = "max_length"
    MIN_LENGTH = "min_length"
    MAX_VALUE = "max_value"
    MIN_VALUE = "min_value"
    INVALID_CHOICE = "invalid_choice"
    DOES_NOT_EXIST = "does_not_exist"
    UNIQUE = "unique"
    EMPTY_BODY = "empty_body"
    # Accounts.
    EMAIL_TAKEN = "email_taken"
    USERNAME_TAKEN = "username_taken"
    PASSWORD_TOO_SHORT = "password_too_short"
    PASSWORD_TOO_COMMON = "password_too_common"
    PASSWORD_ENTIRELY_NUMERIC = "password_entirely_numeric"
    PASSWORD_TOO_SIMILAR = "password_too_similar"
    PASSWORD_CHANGE_NOT_ALLOWED = "password_change_not_allowed"
    CURRENT_PASSWORD_WRONG = "current_password_wrong"
    # Flats and invitations.
    ALREADY_IN_FLAT = "already_in_flat"
    INVITATION_INVALID = "invitation_invalid"
    INVITATION_EXPIRED = "invitation_expired"
    # Budget.
    PAYER_NOT_IN_FLAT = "payer_not_in_flat"
    RECEIVER_NOT_IN_FLAT = "receiver_not_in_flat"
    SHARER_NOT_IN_FLAT = "sharer_not_in_flat"
    REPAYMENT_TO_ONESELF = "repayment_to_oneself"
    CURRENCY_NOT_CHANGEABLE = "currency_not_changeable"
    MAIN_BUDGET_NOT_DELETABLE = "main_budget_not_deletable"
    BUDGET_HAS_EXPENSES = "budget_has_expenses"
    # Documents.
    URL_NOT_HTTPS = "url_not_https"


CODES = frozenset(code.value for code in ErrorCode)

# A generic code of DRF that has its own code on one field.
FIELD_CODES = {
    ("email", "unique"): ErrorCode.EMAIL_TAKEN,
    ("username", "unique"): ErrorCode.USERNAME_TAKEN,
}

# The key DRF gives to the errors of a serializer that are not about one field.
NON_FIELD_KEYS = {"non_field_errors"}

VALIDATION_DETAIL = "Invalid input."


class Conflict(exceptions.ValidationError):
    """A validation error answered with 409: the value is taken by someone else."""

    status_code = status.HTTP_409_CONFLICT


def password_errors(error):
    """The DRF error details of a Django password `ValidationError`, codes kept."""
    return [
        exceptions.ErrorDetail(message, code=item.code)
        for item in error.error_list
        for message in item.messages
    ]


def error_body(code, detail, errors=()):
    return {"code": str(code), "detail": str(detail), "errors": list(errors)}


def _known(code, fallback):
    code = str(code)
    return code if code in CODES else str(fallback)


def _flatten(detail, path=()):
    """Yield one `{field, code, detail}` per error of a validation detail."""
    if isinstance(detail, dict):
        for key, value in detail.items():
            sub_path = path if key in NON_FIELD_KEYS else (*path, str(key))
            yield from _flatten(value, sub_path)
    elif isinstance(detail, (list, tuple)):
        for index, item in enumerate(detail):
            # A list of errors on one field, or one entry per item of a list field.
            nested = isinstance(item, (dict, list, tuple))
            yield from _flatten(item, (*path, str(index)) if nested else path)
    elif detail:
        field = ".".join(path) or None
        code = getattr(detail, "code", ErrorCode.INVALID)
        leaf = path[-1] if path else None
        code = FIELD_CODES.get((leaf, code), code)
        yield {
            "field": field,
            "code": _known(code, ErrorCode.INVALID),
            "detail": str(detail),
        }


def _kind(exc):
    """The top-level code and detail of an API exception that is not a validation."""
    detail = exc.detail
    # simplejwt sends {"detail", "code", "messages"} for a refused token.
    if isinstance(detail, dict):
        code = detail.get("code", exc.default_code)
        detail = detail.get("detail", exc.default_detail)
    elif isinstance(detail, (list, tuple)):
        code = getattr(detail[0], "code", exc.default_code) if detail else None
        detail = " ".join(str(item) for item in detail)
    else:
        code = getattr(detail, "code", exc.default_code)

    fallback = getattr(exc, "default_code", ErrorCode.SERVER_ERROR)
    return _known(code, _known(fallback, ErrorCode.SERVER_ERROR)), detail


def exception_handler(exc, context):
    """`REST_FRAMEWORK["EXCEPTION_HANDLER"]`: the one shape of every API error.

    An exception that is not an API error (a bug) is left to Django, which logs
    it and answers 500 through `server_error` below.
    """
    if isinstance(exc, Http404):
        exc = exceptions.NotFound()
    elif isinstance(exc, DjangoPermissionDenied):
        exc = exceptions.PermissionDenied()

    if not isinstance(exc, exceptions.APIException):
        return None

    headers = {}
    if getattr(exc, "auth_header", None):
        headers["WWW-Authenticate"] = exc.auth_header
    if getattr(exc, "wait", None):
        headers["Retry-After"] = str(int(exc.wait))

    if isinstance(exc, exceptions.ValidationError):
        body = error_body(
            ErrorCode.VALIDATION_ERROR, VALIDATION_DETAIL, _flatten(exc.detail)
        )
    else:
        body = error_body(*_kind(exc))

    set_rollback()
    return Response(body, status=exc.status_code, headers=headers)


def _is_api(request):
    return request.path.startswith("/api/")


def not_found(request, exception):
    """`handler404`: a path of the API that matches no route."""
    if not _is_api(request):
        return defaults.page_not_found(request, exception)
    return JsonResponse(
        error_body(ErrorCode.NOT_FOUND, exceptions.NotFound.default_detail),
        status=status.HTTP_404_NOT_FOUND,
    )


def server_error(request):
    """`handler500`: an exception nobody handled. Django has already logged it."""
    if not _is_api(request):
        return defaults.server_error(request)
    return JsonResponse(
        error_body(ErrorCode.SERVER_ERROR, "A server error occurred."),
        status=status.HTTP_500_INTERNAL_SERVER_ERROR,
    )
