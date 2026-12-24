# Backend rules (`server/`)

## How the code is organised

- Models: `api/models/<name>_model.py`, re-exported in `api/models/__init__.py`.
- Serializers: `api/serializers/<name>_serializer.py`.
- Views: DRF viewsets, `api/views/<name>_view.py`.
- Routes: all in `gobiloc/urls.py`, under `api/v1/`. Routes of a flat are nested routers
  (`rest_framework_nested`): the URL gives `flat_pk`, then `todo_pk` or `budget_pk`.
- Tests: `api/tests/<subject>/test_*.py`, each folder with an `__init__.py`.
- Authentication is JWT and `IsAuthenticated` is the default permission (`settings.py`).

## A route is four things

1. **A view**: a viewset that lists only the actions it supports (mixins rather than
   `ModelViewSet` when it does not do everything).
2. **A serializer**: explicit `fields`, never `"__all__"`.
3. **A membership check**: the flat of the URL must be `request.user.flat_share`, and each
   parent of the URL (`todo_pk`, `budget_pk`) must belong to that flat. The check must run for
   every method. `get_queryset` is not called on `create`: a check that lives only there leaves
   POST open. Use a permission class, or repeat the check in `perform_create`.
4. **Tests**, with the "member of another flat" case for each method the route has: read
   (list and detail), create, update, delete. Expect 403 or 404, and assert that nothing was
   written.

## Ids from the request body

Never trust an id from the body for ownership (`flat_share`, `user`, `budget`, `todo`):

- Take the parent from the URL, after the membership check, and set it in `perform_create`
  (`serializer.save(flat_share=flat)`); make the field read-only in the serializer.
- The author is `request.user`, not a `user` id sent by the client.
- When an id must come from the body, check that the object belongs to the user's flat before
  saving.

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
  `server/.env.example` with an empty value.
- `seed_demo` and `access_probe` are development commands: they refuse to run when `DEBUG` is
  off. Keep that guard (`api/management/debug_guard.py`) on any command that writes test data.
