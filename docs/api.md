# API reference

The routes of the Django REST API, checked against `server/gobiloc/urls.py`, the viewsets in
`server/api/views/` and the serializers in `server/api/serializers/`.

- [Conventions](#conventions)
- [Route list](#route-list)
- [Authentication](#authentication)
- [Users](#users)
- [Flats](#flats)
- [Invitations](#invitations)
- [Checklists (todo)](#checklists-todo)
- [Tasks](#tasks)
- [Budgets](#budgets)
- [Expenses](#expenses)
- [Not in the API](#not-in-the-api)

## Conventions

- **Base URL.** Every route starts with `/api/v1/`. Locally: `http://localhost:8000/api/v1/`.
- **Trailing slash.** Every path ends with `/`.
- **Format.** Requests and responses are JSON.
- **Authentication.** Every route needs an access token, except registration
  (`POST /user/`), login (`POST /token/`) and refresh (`POST /token/refresh/`). Send it in
  a header: `Authorization: Bearer <access token>`.
- **No pagination, no filters.** List routes return a plain JSON array.
- **Ids in paths.** `{flat_id}`, `{todo_id}`, `{budget_id}` and `{id}` are integer primary
  keys.

Errors shared by all protected routes:

| Case | Status | Body |
|---|---|---|
| No `Authorization` header | 401 | `{"detail": "Authentication credentials were not provided."}` |
| Invalid or expired access token | 401 | `detail` is `"Given token not valid for any token type"`, with `code` and `messages` |
| Validation error | 400 | One key per field, each with a list of messages, for example `{"name": ["This field is required."]}` |

Errors shared by the routes nested under `/flat/{flat_id}/` (todo, task, budget, expense),
when the membership check runs:

| Case | Status |
|---|---|
| The flat does not exist | 404 |
| The flat exists but the user is not a member | 403 |

The wording of the 404 `detail` message belongs to Django REST Framework and changes between
releases. Rely on the status code.

The membership check does not run on every action yet. See
[Per-flat isolation](architecture.md#per-flat-isolation) and
[issue #88](https://github.com/elsacatoire/Gobiloc/issues/88).

## Route list

All paths are relative to `/api/v1/`.

| Method | Path | Purpose | Auth |
|---|---|---|---|
| POST | `token/` | Log in | No |
| POST | `token/refresh/` | Get a new token pair | No |
| POST | `user/` | Register | No |
| GET | `user/` | The current user, in a one-item array | Yes |
| GET, PUT, PATCH, DELETE | `user/{id}/` | Read, update, delete the current user | Yes |
| POST | `flat/` | Create a flat | Yes |
| GET, PUT, PATCH | `flat/{id}/` | Read, update a flat | Yes |
| GET | `flat/{id}/users_with_expenses/` | Total expenses per flatmate | Yes |
| POST | `flat/{flat_id}/create-invite/` | Create an invitation code | Yes |
| POST | `accept-invite/` | Join a flat with a code | Yes |
| GET, POST | `flat/{flat_id}/todo/` | List, create checklists | Yes |
| GET, PUT, PATCH, DELETE | `flat/{flat_id}/todo/{id}/` | One checklist | Yes |
| GET, POST | `flat/{flat_id}/todo/{todo_id}/task/` | List, create tasks | Yes |
| GET, PUT, PATCH, DELETE | `flat/{flat_id}/todo/{todo_id}/task/{id}/` | One task | Yes |
| GET, POST | `flat/{flat_id}/budget/` | List, create budgets | Yes |
| GET, PUT, PATCH, DELETE | `flat/{flat_id}/budget/{id}/` | One budget | Yes |
| POST | `flat/{flat_id}/budget/{budget_id}/expense/` | Create an expense | Yes |
| DELETE | `flat/{flat_id}/budget/{budget_id}/expense/{id}/` | Delete an expense | Yes |

Outside `/api/v1/`, the Django admin site is served at `/admin/`.

## Authentication

Tokens are JSON Web Tokens issued by `djangorestframework-simplejwt`. The lifetimes come from
`SIMPLE_JWT` in `server/gobiloc/settings.py`:

```python
"ACCESS_TOKEN_LIFETIME": timedelta(hours=20),
"REFRESH_TOKEN_LIFETIME": timedelta(days=90),
"ROTATE_REFRESH_TOKENS": True,
"BLACKLIST_AFTER_ROTATION": True,
```

So an access token lasts 20 hours and a refresh token 90 days.

### POST /api/v1/token/

Log in. No authentication.

Request:

| Field | Type | Required |
|---|---|---|
| `email` | string | Yes |
| `password` | string | Yes |

```json
{ "email": "test@test.com", "password": "<password>" }
```

Response, 200:

| Field | Content |
|---|---|
| `access` | The access token |
| `refresh` | The refresh token |

The access token carries these claims: `user_id`, `username`, `flat_id` (`null` when the user
has no flat), plus the standard `token_type`, `exp`, `iat` and `jti`.

Errors:

| Case | Status | Body |
|---|---|---|
| `email` or `password` missing | 400 | `{"email": ["This field is required."]}` (one key per missing field) |
| Wrong credentials | 401 | `{"detail": "No active account found with the given credentials"}` |

Registration stores the e-mail in lower case, and login compares it as typed. Log in with the
lower-case address.

### POST /api/v1/token/refresh/

Exchange a refresh token for a new pair. No authentication.

Request:

| Field | Type | Required |
|---|---|---|
| `refresh` | string | Yes |

Response, 200: `access` and `refresh`. Because of `ROTATE_REFRESH_TOKENS`, the response holds a
new refresh token. Because of `BLACKLIST_AFTER_ROTATION`, the refresh token that was sent is
blacklisted and cannot be used again.

Errors: 400 when `refresh` is missing, 401 when the refresh token is invalid, expired or
blacklisted.

### Logout

There is no logout route. The client logs out by deleting its stored tokens.

## Users

Viewset: `UserViewSet` (`server/api/views/user_view.py`). Serializer: `UserSerializer`.

User fields in responses:

| Field | Type | Notes |
|---|---|---|
| `username` | string | Unique, 150 characters at most |
| `email` | string | Unique |
| `date_joined` | datetime | Read only |
| `flat_share_id` | integer or `null` | Read only |

`password` is accepted in requests and never returned. The user `id` is not in the response;
it is in the `user_id` claim of the access token.

### POST /api/v1/user/

Register. No authentication.

Request:

| Field | Type | Required |
|---|---|---|
| `username` | string | Yes |
| `email` | string | Yes |
| `password` | string | Yes |

Response, 201. The user is wrapped in a `user` key:

```json
{
  "user": {
    "username": "test",
    "email": "test@test.com",
    "date_joined": "2024-10-20T17:45:00.786275Z",
    "flat_share_id": null
  }
}
```

The e-mail is stored in lower case.

Errors:

| Case | Status | Body |
|---|---|---|
| A field is missing | 400 | `{"username": ["This field is required."]}` |
| A field is an empty string | 400 | `{"username": ["This field may not be blank."]}` |
| Username already taken | 409 | `{"username": ["A user with that username already exists."]}` |
| E-mail already taken | 409 | `{"email": ["user with this email already exists."]}` |
| Password rejected | 400 | `{"password": [...]}` with one or more of the messages below |

Password messages, from the four validators of `AUTH_PASSWORD_VALIDATORS`:

- `The password is too similar to the username.`
- `The password is too similar to the email.`
- `This password is too short. It must contain at least 8 characters.`
- `This password is too common.`
- `This password is entirely numeric.`

### GET /api/v1/user/

Returns an array with one item: the current user. A user never sees other users here.

### GET, PUT, PATCH, DELETE /api/v1/user/{id}/

Read, update or delete the current user. `{id}` must be the id of the current user: any
other id returns 404.

- `GET` returns the user fields, 200.
- `PUT` needs `username`, `email` and `password`. `PATCH` takes any of them. Both return the
  user fields, 200.
- `DELETE` returns 204.

Do not send `password` on `PUT` or `PATCH`: the update does not hash it, and the account can
no longer log in afterwards (audit finding S3,
[issue #91](https://github.com/elsacatoire/Gobiloc/issues/91)).

## Flats

Viewset: `FlatShareViewSet` (`server/api/views/flat_share_view.py`). Serializer:
`FlatSerializer`. There is no route to list flats and none to delete a flat.

Flat fields in responses:

| Field | Type | Notes |
|---|---|---|
| `id` | integer | Read only |
| `name` | string | 50 characters at most |
| `description` | string or `null` | 255 characters at most |
| `users` | array of `{ "id", "username" }` | Read only |

```json
{
  "id": 21,
  "name": "Le Mordor",
  "description": null,
  "users": [{ "id": 7, "username": "Patrick" }]
}
```

### POST /api/v1/flat/

Create a flat. The current user becomes its first member.

Request:

| Field | Type | Required |
|---|---|---|
| `name` | string | Yes |
| `description` | string or `null` | No |

Response, 201: the flat fields.

The `flat_id` claim of a token is written at login. Tokens issued before the flat was created
keep the old value, also after a refresh. `GET /user/` returns the current `flat_share_id`.

Errors:

| Case | Status | Body |
|---|---|---|
| The user is already in a flat | 400 | `{"error": "User is already in a flat."}` |
| `name` missing | 400 | `{"name": ["This field is required."]}` |
| `name` empty | 400 | `{"name": ["This field may not be blank."]}` |

### GET /api/v1/flat/{id}/

Response, 200: the flat fields.

Error: 404 when the flat does not exist, or exists but the user is not a member.

### PUT, PATCH /api/v1/flat/{id}/

`PUT` needs `name`; `description` is optional. `PATCH` takes either or both.

Response, 200: the flat fields.

Errors: 404 as for `GET`, 400 on validation errors.

### GET /api/v1/flat/{id}/users_with_expenses/

Total amount of expenses per member of the flat.

Response, 200: an array.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | User id |
| `username` | string | |
| `total_expenses` | string or number | Sum of the user's expense amounts, as a decimal string such as `"50.00"`; the number `0` when the user has no expense |

The sum covers all the expenses of the user, not only those of this flat (audit finding S9,
[issue #95](https://github.com/elsacatoire/Gobiloc/issues/95)).

Error: 404 when the flat does not exist, or exists but the user is not a member.

## Invitations

Viewsets: `CreateInvitationViewSet` and `AcceptInvitationViewSet`
(`server/api/views/invitation_view.py`).

### POST /api/v1/flat/{flat_id}/create-invite/

Create an invitation code for the flat of the current user. No body.

The invitation is always created for the flat of the current user. The `{flat_id}` of the
path is not used.

Response, 201:

| Field | Type | Notes |
|---|---|---|
| `invited_by` | string | The e-mail of the user who created the invitation |
| `flat_share` | integer | Flat id |
| `code` | string | 20 characters: the start of a UUID, hyphens included |
| `created_at` | datetime | |

```json
{
  "invited_by": "test@test.com",
  "flat_share": 24,
  "code": "951385d8-4fa0-78f2-5",
  "created_at": "2024-10-20T17:45:00.786275Z"
}
```

A code is valid for 7 days. It is not consumed when someone uses it.

Error:

| Case | Status | Body |
|---|---|---|
| The user has no flat | 403 | `{"error": "User does not have a flat share"}` |

### POST /api/v1/accept-invite/

Join the flat of an invitation.

Request:

| Field | Type | Required |
|---|---|---|
| `invitation_code` | string | Yes |

Response, 200: `{"message": "Invitation accepted"}`.

As for flat creation, tokens issued before keep their old `flat_id` claim.

Errors, all 400:

| Case | Body |
|---|---|
| The user is already in a flat | `{"error": "User is already in a flat share"}` |
| No invitation with this code, or no code sent | `{"error": "Invalid invitation code"}` |
| The invitation is older than 7 days | `{"error": "Invitation expired"}` |

## Checklists (todo)

Viewset: `TodoViewSet` (`server/api/views/todo_view.py`). Serializer: `TodoSerializer`. The
client calls these "checklists"; the API calls them "todo".

Checklist fields in responses:

| Field | Type | Notes |
|---|---|---|
| `id` | integer | Read only |
| `name` | string | 50 characters at most |
| `category` | integer or `null` | Id of a `Category` |
| `tasks` | array of tasks | Read only. See [Tasks](#tasks) |
| `updateDate` | datetime | Read only, set on each save |

```json
{
  "id": 20,
  "name": "Courses",
  "category": null,
  "tasks": [
    { "id": 1, "todo": 20, "content": "Tofu", "done": false },
    { "id": 2, "todo": 20, "content": "Patate", "done": true }
  ],
  "updateDate": "2024-10-20T17:45:00.786275Z"
}
```

The flat is not a field: it comes from `{flat_id}` in the path.

### GET /api/v1/flat/{flat_id}/todo/

Response, 200: an array of the checklists of the flat, each with its tasks. An empty array
when there is none.

Errors: 404 when the flat does not exist, 403 when the user is not a member.

### POST /api/v1/flat/{flat_id}/todo/

Request:

| Field | Type | Required |
|---|---|---|
| `name` | string | Yes |
| `category` | integer or `null` | No. `null` when left out |

Response, 201: the checklist fields, with an empty `tasks` array.

Errors: 400 when `name` is missing or empty, 404 when the flat does not exist.

### GET, PUT, PATCH, DELETE /api/v1/flat/{flat_id}/todo/{id}/

- `GET` returns the checklist with its tasks, 200.
- `PUT` needs `name`. `PATCH` takes `name`, `category` or both. Both return the checklist, 200.
- `DELETE` returns 204. The tasks of the checklist are deleted with it.

Errors: 404 when the flat or the checklist does not exist, or when the checklist belongs to
another flat; 403 when the user is not a member of the flat.

## Tasks

Viewset: `TaskViewSet` (`server/api/views/task_view.py`). Serializer: `TaskSerializer`.

Task fields:

| Field | Type | Notes |
|---|---|---|
| `id` | integer | Read only |
| `todo` | integer | Id of the checklist. Required in the body on create |
| `content` | string | 127 characters at most |
| `done` | boolean | `false` by default |

### GET /api/v1/flat/{flat_id}/todo/{todo_id}/task/

Response, 200: an array of the tasks of the checklist.

### POST /api/v1/flat/{flat_id}/todo/{todo_id}/task/

Request:

| Field | Type | Required |
|---|---|---|
| `todo` | integer | Yes. Send the same id as `{todo_id}` |
| `content` | string | Yes |
| `done` | boolean | No |

Response, 201: the task fields.

Error: 400 when `todo` or `content` is missing.

### GET, PUT, PATCH, DELETE /api/v1/flat/{flat_id}/todo/{todo_id}/task/{id}/

- `GET` returns the task, 200.
- `PUT` needs `todo` and `content`. `PATCH` takes any field, for example `{"done": true}`.
  Both return the task, 200.
- `DELETE` returns 204.

Errors for the routes that read, update or delete:

| Case | Status | Body |
|---|---|---|
| The checklist or the flat does not exist | 404 | |
| The checklist is not in this flat, or the user is not a member | 403 | `{"detail": "You are not allowed to perform this action."}` |
| The task does not exist in this checklist | 404 | |
| `PATCH` with an empty body | 400 | `{"detail": "The request body is empty."}` |

## Budgets

Viewset: `BudgetViewSet` (`server/api/views/budget_view.py`). Serializer: `BudgetSerializer`.
The client only calls `GET /flat/{flat_id}/budget/` and uses the first budget of the array.
Nothing creates a budget automatically: create one through this API or the admin site.

Budget fields:

| Field | Type | Notes |
|---|---|---|
| `id` | integer | Read only |
| `name` | string | 100 characters at most |
| `flat_share` | integer | Flat id |
| `expenses` | array of expenses | Read only. See [Expenses](#expenses) |

### GET /api/v1/flat/{flat_id}/budget/

Response, 200: an array of the budgets of the flat, each with its expenses.

Errors: 404 when the flat does not exist, 403 when the user is not a member.

### POST /api/v1/flat/{flat_id}/budget/

Request:

| Field | Type | Required |
|---|---|---|
| `name` | string | Yes |
| `flat_share` | integer | Yes. The serializer requires it, then the view replaces it with `{flat_id}` |

Response, 201: the budget fields.

Errors: 400 when a field is missing, 404 when the flat does not exist.

### GET, PUT, PATCH, DELETE /api/v1/flat/{flat_id}/budget/{id}/

- `GET` returns the budget with its expenses, 200.
- `PUT` needs `name` and `flat_share`. `PATCH` takes either. Both return the budget, 200.
- `DELETE` returns 204. The expenses of the budget are deleted with it.

Errors: 404 when the flat or the budget does not exist, 403 when the user is not a member.

## Expenses

Viewset: `ExpenseViewSet` (`server/api/views/expense_view.py`). Serializer:
`ExpenseSerializer`. Only create and delete exist. Expenses are read through their budget.

Expense fields:

| Field | Type | Notes |
|---|---|---|
| `id` | integer | Read only |
| `budget` | integer | Budget id |
| `description` | string | |
| `amount` | string | Decimal with 2 places, 10 digits at most, for example `"12.50"` |
| `user` | integer | Id of the user who paid |
| `username` | string | Read only. Username of `user` |
| `date` | datetime | |

### POST /api/v1/flat/{flat_id}/budget/{budget_id}/expense/

Request:

| Field | Type | Required |
|---|---|---|
| `budget` | integer | Yes. Send the same id as `{budget_id}` |
| `description` | string | Yes |
| `amount` | decimal | Yes |
| `user` | integer | Yes |
| `date` | datetime | Yes |

Response, 201: the expense fields.

Error: 400 when a field is missing or invalid.

### DELETE /api/v1/flat/{flat_id}/budget/{budget_id}/expense/{id}/

Response, 204.

Errors:

| Case | Status |
|---|---|
| The budget or the flat does not exist | 404 |
| The budget is not in this flat, or the user is not a member | 403 |
| The expense does not exist in this budget | 404 |

## Not in the API

- **No Swagger or OpenAPI route.** `drf-yasg` is listed in `server/requirements.txt`, but it
  is not in `INSTALLED_APPS` and no URL serves it.
- **No logout route**, no password reset, no route to leave a flat.
- **No route for categories.** `Category` rows are managed in the admin site.
- A Postman collection is in `api-test/`. It was not checked against this page.
