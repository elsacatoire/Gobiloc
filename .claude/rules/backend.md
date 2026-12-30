# Backend rules (`server/`)

## How the code is organised

- Models: `api/models/<name>_model.py`, re-exported in `api/models/__init__.py`.
- Serializers: `api/serializers/<name>_serializer.py`.
- Views: DRF viewsets, `api/views/<name>_view.py`.
- Routes: all in `gobiloc/urls.py`, under `api/v1/`. Routes of a flat are on one nested router
  (`flat_router`, `rest_framework_nested`), with one more for each second level: the URL gives
  `flat_pk`, then `todo_pk` or `budget_pk`.
- Rules about a model live in its model file (`Invitation.LIFETIME`, `expires_at`,
  `FlatShare.delete_if_empty`, `User.has_flat`), not in a view: views and serializers both
  import models, never each other.
- Tests: `api/tests/<subject>/test_*.py`, each folder with an `__init__.py`. See
  [Tests](#tests) below.
- Authentication is JWT and `IsAuthenticated` is the default permission (`settings.py`).
- Rate limits: `api/throttles.py`, with the rates in `THROTTLE_RATES` (`settings.py`). The
  test runner (`gobiloc/test_runner.py`) turns them off; a test about a limit sets its own
  with `override_settings(THROTTLE_RATES=...)`.

## Names and comments

- Names: `created_at` and `updated_at` for the dates set by Django; the `related_name` of a
  foreign key is the plural of the model that holds it (`user.expenses`); a closed list of values
  is a `TextChoices` class named in the singular (`Diet`, `UserStatus`), next to its model.
- Import a model from the package (`from api.models import Budget`). Inside `api/models/`, and
  there only, from its file: the package would import itself.
- Use what DRF gives before writing it: `perform_create` rather than `create`, the `create` of a
  serializer when several objects are made, a default value on the field. Mixins come before
  `GenericViewSet`.
- A comment says why, in one or two lines, when a good name is not enough: a rule of the product, a
  trap, a lock. It does not tell what the next line does. A longer reason goes in `docs/`, with its
  path in the comment.

## A route is four things

1. **A view**: a viewset that lists only the actions it supports (mixins rather than
   `ModelViewSet` when it does not do everything).
2. **A serializer**: explicit `fields`, never `"__all__"`.
3. **A membership check**: `permission_classes = [IsAuthenticated, IsFlatMember]`
   (`api/permissions.py`) on every viewset under `/flat/<id>/`. It refuses non-members (403)
   and unknown flats (404) for every method. Each parent of the URL (`todo_pk`, `budget_pk`)
   must belong to that flat: load it with the flat as a filter
   (`get_object_or_404(Todo, pk=…, flat_share_id=…)`, as `TaskViewSet.get_todo` does). Never
   put the check in `get_queryset` alone: it is not called on `create`, which leaves POST
   open.
4. **Tests**, with the "member of another flat" case for each method the route has: read
   (list and detail), create, update, delete. Expect 403 or 404, and assert that nothing was
   written.

## Tests

- One folder per subject (`authentication/`, `budget/`, `flat_share/`, `invitation/`,
  `management/`, `profile/`, `todo/`), never per layer: no `models/`, `serializers/` or
  `views/` folder. The model, serializer and view tests of a budget are all in `budget/`
  (`test_budget_model.py`, `test_budget_serializer.py`, `test_budget_view.py`); expenses go
  with their budget, tasks with their checklist. Only the tests about the API as a whole
  (`test_errors.py`, `test_settings.py`) are at the root.
- Build the data with the factories of `api/tests/helpers.py`: `make_flat(name)`,
  `make_user(name, flat)` (email `<name>@test.com`, extra model fields as keywords),
  `make_budget(flat, name)`, `make_todo(flat, name)`. No `_user` helper in a test class, no
  `create_user` or `FlatShare.objects.create` in a `setUp`. A direct `Model.objects.create`
  stays where the creation is what the test is about.
- Log in with `self.client.force_authenticate(user=…)`. Only the tests about tokens (login,
  refresh, logout, an invalid token) send a real JWT.

## Errors

- Every error answer has the shape `{code, detail, errors[]}`, built by the exception handler
  of `api/errors.py`. The client translates the codes and never shows `detail`
  (`docs/api.md`, "Errors").
- Refuse a request by raising a DRF exception with a code of `ErrorCode`
  (`raise ValidationError("…", code=ErrorCode.ALREADY_IN_FLAT)`), in views and serializers
  alike. Never `return Response({"error": …}, status=400)`: it skips the handler.
- A new code goes in `ErrorCode`, in the tables of `docs/api.md`, in `api/error_codes.json`
  (`make -C server error-codes` writes it) and in `apiErrorKeys` of the client
  (`client/api/apiError.ts`); tests on both sides fail on a missed step. A code is never
  renamed once released. A code that is not in `ErrorCode` is replaced by the generic
  code of its kind before it leaves the API.
- `detail` is an English sentence for developers. Tests assert the status and the code, not
  the sentence.

## Ids from the request body

Never trust an id from the body for ownership (`flat_share`, `user`, `budget`, `todo`):

- Take the parent from the URL, after the membership check, and set it in `perform_create`
  (`serializer.save(flat_share=flat)`); make the field read-only in the serializer.
- The author is `request.user` by default, not a `user` id sent by the client.
- When an id must come from the body, check that the object belongs to the flat of the URL
  before saving (`ExpenseSerializer.validate_user` does it for the payer of an expense).

## Checks

- A model change comes with its migration: `make -C server migrations-check`. Migrations are
  generated (`manage.py makemigrations`), not written by hand, and not linted.
- Ruff, lint and format: `make -C server lint` (fix with `make -C server format`). The rule set
  is in `server/pyproject.toml`.
- Tests: `make -C server test`. They need the database of `server/.env`.
- Access: `make -C server probe` lists the routes of a flat that a non-member can use. It is
  not part of `make check`.

## Settings and data

- Settings come from `server/.env` through `decouple`. A new setting goes in
  `server/.env.example` with an empty value. One that is not a text has its cast (`cast=bool`,
  `cast=Csv()`): without it, `"False"` is true. `DEBUG` is a real boolean (`cast=bool`), off by
  default; off, it turns on the HTTPS redirect, secure cookies and HSTS.
- `seed_demo` and `access_probe` are development commands: they refuse to run when `DEBUG` is
  off. Keep that guard (`api/management/debug_guard.py`) on any command that writes test data.
