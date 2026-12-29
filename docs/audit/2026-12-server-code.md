# Audit: the code of the server

Answer to [issue #254](https://github.com/elsacatoire/Gobiloc/issues/254): does the server follow
the usual practices of Python, Django and Django REST Framework (DRF), so that a person or an
agent who has never seen the project understands it? What is fixed is in the same pull request.

**Short answer: the base is sound**, with one file per model, serializer and view, one shape of
error, and tests on access. What drifted was names, long comments, and views that did by hand what
DRF or a model already does.

**No answer of the API changes, except one name**: the date of a checklist is `updated_at` instead
of `updateDate`. The client is changed in the same pull request.

## What was found and fixed

| Subject | Before | Now |
|---|---|---|
| Names | `Todo.updateDate`, the only name in camel case | `updated_at`, as in `Document` |
| Names | The expenses of a user were `user.users` | `user.expenses` |
| Lists of choices | Lists of pairs with constants beside them for some, `TextChoices` for others | `TextChoices` everywhere: `Diet.VEGAN`, `UserStatus.AWAY` |
| Creating a flat | The view took the currency out of the input and created the budget | `FlatSerializer.create` creates the flat and its budget; the view adds the user |
| Creating an invitation | The view wrote the whole answer, with a loop to find a free code | The code is the default value of the field; the view is a `perform_create` |
| Viewsets | `GenericViewSet` before the mixins, against the order DRF documents | Mixins first |
| Accounts | A check that could never be reached, a `try` around the whole registration | Removed; the `try` holds the validation only |
| Login | A serializer in the file of the view | `token_serializer.py` |
| Settings | 26 JWT settings that repeated the default values | The 4 that differ |
| Imports | `api.models` or `api.models.<file>`, at random | `api.models` outside the models |
| Admin | A list, a task, a category and a flat shown as "Todo object (3)" | Their name |
| Comments | Paragraphs that told the code again, a test left in comments, tests described in French | Short, on the reason only; the rest is gone |

## What keeps it that way

Ruff now checks more: names (`N`), Django (`DJ`), long lines (`E501`), code left in comments
(`ERA`), and the simpler way to write a thing (`UP`, `SIM`, `C4`, `PIE`, `RET`). One rule is off:
`DJ001` refuses `null` on a text, and here null means "not given" and is part of the API. The rules
on names and comments are in `.claude/rules/backend.md`.

## Left out: to be decided

- **Unused fields**: `User.phone`, `User.date_updated`, `Task.update_date`. The question was asked in
  issue #216. `User.first_name` and `User.last_name` are filled by the demo data only.
- **`Todo` or checklist**: the server says `todo`, the interface says "liste". The question is open
  in issue #224.
- **An empty `PATCH`** is refused on a task (`CheckEmptyPatchMixin`) and accepted everywhere else.
  DRF accepts it. Removing the exception would remove the error code `empty_body`.
- **Two routes `users_with_expenses/`**: the one of the flat gives the main budget, which the one of
  the budget gives too. The client calls neither since
  [2026-12-api-calls.md](2026-12-api-calls.md).
