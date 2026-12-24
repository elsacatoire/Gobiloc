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
- `settings.DEBUG` is read from `.env` without a cast: it is a string, and `"False"` is true
  for Python. Test it with `debug_enabled()` from `api/management/debug_guard.py`, not with
  `if settings.DEBUG`. (Claude setup, issue #87, 2026-12-24)
- A management command that uses DRF's `APIClient` outside the test runner must allow the
  `testserver` host itself (the test runner adds it to `ALLOWED_HOSTS`, a command does not),
  or every request answers 400. (access probe, issue #87, 2026-12-24)
