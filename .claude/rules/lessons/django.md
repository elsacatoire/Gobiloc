# Lessons: Django, DRF, Ruff

- Run the tests from `server/` (`make -C server test`). `python server/manage.py test` from
  the repository root discovers 0 tests and exits 0: it looks green and checks nothing.
  (CI setup, 2026-12)
- In `api/models/`, a model imports another one from its sibling module
  (`from api.models.user_model import User`), not from the package (`from api.models import
  User`). Sorting the imports of `api/models/__init__.py` exposed a circular import that the
  old order was hiding. (Ruff setup, 2026-12)
- The Ruff rule set is explicit in `server/pyproject.toml`, so a new Ruff release does not
  change what is checked. RUF012 is ignored: it flags the declarative class attributes of
  Django and DRF (`fields = [...]`, `REQUIRED_FIELDS = [...]`), which are never mutated.
  (Ruff setup, 2026-12)
- A `decouple` setting read without a cast is a string, and `"False"` is true for Python:
  always pass `cast=bool` (or `cast=Csv()` for a list). `DEBUG` had this bug until issue #89;
  it is now a real boolean, `False` by default. `debug_enabled()` in
  `api/management/debug_guard.py` accepts both a boolean and a string, so the development
  commands still use it. (Claude setup, issue #87, 2026-12-24; fixed by issue #89)
- `get_queryset` is not called on `create`: a membership check written there leaves POST
  open. Check in a permission class (`IsFlatMember`), which DRF runs before every action.
  (issue #88, 2026-12)
- `DEBUG=False` turns on `SECURE_SSL_REDIRECT`: `runserver` then answers every request with a
  redirect to HTTPS, which it does not serve. A local `server/.env` needs `DEBUG=True`.
  (issue #89, 2026-12)
- A management command that uses DRF's `APIClient` outside the test runner must allow the
  `testserver` host itself (the test runner adds it to `ALLOWED_HOSTS`, a command does not),
  or every request answers 400. (access probe, issue #87, 2026-12-24)
- A view that answers `return Response({"error": …}, status=400)` skips DRF's exception
  handler: raise a DRF exception instead, so the one handler shapes every error. And a
  `Response` returned from `perform_update` is ignored: only an exception stops the save.
  (API error codes, issue #181, 2026-12-27)
- Django password validators carry a code on each error (`password_too_short`…):
  `e.messages` drops it, `e.error_list` keeps it. (API error codes, issue #181, 2026-12-27)
- A route that needs its own code on a rate limit overrides `throttled()` on the view and
  raises `Throttled(wait, detail=..., code=ErrorCode.<NAME>)`: the handler keeps the code and
  the `Retry-After` header. The throttle class itself cannot choose the code. (profile
  suggestions, issue #206, 2026-12-27)
