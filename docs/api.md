# API reference

The routes of the Django REST API, checked against `server/gobiloc/urls.py`, the viewsets in
`server/api/views/` and the serializers in `server/api/serializers/`.

- [Conventions](#conventions)
- [Errors](#errors)
- [Route list](#route-list)
- [Authentication](#authentication)
- [Rate limits](#rate-limits)
- [Users](#users)
- [Profile suggestions](#profile-suggestions)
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
  (`POST /user/`), login (`POST /token/`), refresh (`POST /token/refresh/`) and logout
  (`POST /token/logout/`). Send it in a header: `Authorization: Bearer <access token>`.
- **No pagination, no filters.** List routes return a plain JSON array.
- **Ids in paths.** `{flat_id}`, `{todo_id}`, `{budget_id}` and `{id}` are integer primary
  keys.

## Errors

Every error answer has the same shape, built by one exception handler
(`exception_handler` in `server/api/errors.py`, set as `EXCEPTION_HANDLER`):

```json
{
  "code": "validation_error",
  "detail": "Invalid input.",
  "errors": [
    { "field": "email", "code": "email_taken", "detail": "user with this email already exists." }
  ]
}
```

| Key | Content |
|---|---|
| `code` | The kind of error. The contract with the client: lower snake case, never renamed once released |
| `detail` | An English sentence for developers and logs. Its wording can change; the client never shows it |
| `errors` | The reasons of a refused input, one entry per field and per reason. Empty for the other kinds of error |
| `errors[].field` | The name of the field (`items.0.name` for a nested one), or `null` when the reason is not about one field |
| `errors[].code` | The reason, a code of the second table below |
| `errors[].detail` | An English sentence, as above |

The codes are the `ErrorCode` enumeration of `server/api/errors.py`. A code that is not in it
never leaves the API: the handler replaces it with the generic code of its kind
(`permission_denied`, `not_found`, `authentication_failed`, `invalid` for a field...). A test
fails when a code is missing from this page.

The client gives each code a text in `client/api/apiError.ts`
([i18n.md](i18n.md#errors-of-the-api)). So that no code ships without one, the list of the
codes is also kept in `server/api/error_codes.json`, written by `make -C server error-codes`:
a test of the API fails when the file is out of date, and a test of the client reads it and
fails when a code has no entry in its table. Both run in `make check` and in CI.

To add a code: add it to `ErrorCode`, to the tables below, run `make -C server error-codes`,
and add it to `apiErrorKeys` in the client.

Kinds of error (`code`):

| Code | Status | Case |
|---|---|---|
| `validation_error` | 400, 409 | The input is refused: `errors` says why. 409 at registration when the username or the e-mail is taken |
| `parse_error` | 400 | The body is not valid JSON |
| `not_authenticated` | 401 | No `Authorization` header |
| `token_not_valid` | 401 | Invalid or expired access token, or invalid, expired or blacklisted refresh token |
| `no_active_account` | 401 | Wrong e-mail or password at login |
| `authentication_failed` | 401 | Any other refused authentication (malformed header, deleted or inactive user, access token issued before the password changed) |
| `not_flat_member` | 403 | The flat of the path exists but the user is not a member, or has no flat |
| `permission_denied` | 403 | Any other refused access |
| `flat_not_found` | 404 | The flat of the path does not exist |
| `not_found` | 404 | The object or a parent named in the path does not exist (or is in another flat), or no route matches the path |
| `method_not_allowed` | 405 | The route does not accept this method |
| `not_acceptable` | 406 | The `Accept` header asks for a format the API does not have |
| `unsupported_media_type` | 415 | The body is not JSON (nor a form) |
| `throttled` | 429 | Rate limit reached, on the [limited routes](#rate-limits). Comes with a `Retry-After` header |
| `suggestion_limit_reached` | 429 | The user has sent too many [profile suggestions](#profile-suggestions). Comes with a `Retry-After` header |
| `server_error` | 500 | A bug of the server |

`not_found` for a path that matches no route and `server_error` are answered by Django, not by
a view: with `DEBUG=True` Django shows its debug page instead.

Reasons of a validation error (`errors[].code`):

| Code | Field | Case |
|---|---|---|
| `required` | any | The field is missing |
| `blank` | any | The field is an empty string |
| `null` | any | The field is `null` |
| `max_length`, `min_length` | any | The text is too long or too short |
| `max_value`, `min_value` | any | The number is too big or too small (an expense `amount` under `0.01`) |
| `invalid_choice` | any | The value is not one of the choices (`avatar`, `category`, `language`, `writing_style`, `diet`, `status`, an item of `allergens`) |
| `does_not_exist` | any | The id names no object (`user`) |
| `unique` | any | The value is already used (see `email_taken` and `username_taken` for accounts) |
| `invalid` | any | Any other refused value: wrong type, wrong format |
| `empty_body` | `null` | `PATCH` of a task with an empty body |
| `email_taken` | `email` | Another account has this e-mail |
| `username_taken` | `username` | Another account has this username |
| `password_too_short` | `password`, `new_password` | Fewer than 8 characters |
| `password_too_common` | `password`, `new_password` | In the list of common passwords |
| `password_entirely_numeric` | `password`, `new_password` | Digits only |
| `password_too_similar` | `password`, `new_password` | Too close to the username or the e-mail |
| `password_change_not_allowed` | `password` | `password` sent to `PUT` or `PATCH /user/{id}/`: use the change-password route |
| `current_password_wrong` | `current_password` | Wrong current password on the change-password route |
| `already_in_flat` | `null` | The user creates or joins a flat while being in one |
| `invitation_invalid` | `invitation_code` | No invitation with this code, or no code sent |
| `invitation_expired` | `invitation_code` | The invitation is older than 7 days |
| `payer_not_in_flat` | `user`, `payer` | The payer of an expense is not a member of the flat, or the payer of a repayment is neither a member nor a former flatmate of the budget |
| `receiver_not_in_flat` | `receiver` | The person repaid is neither a member of the flat nor a former flatmate of the budget |
| `sharer_not_in_flat` | `shared_by` | Someone who shares an expense is not a member of the flat |
| `repayment_to_oneself` | `receiver` | The payer and the receiver of a repayment are the same person |
| `currency_not_changeable` | `currency` | Another currency sent for a budget that has at least one expense or repayment, or a currency sent in an update of a flat (it is a field of the budget) |
| `main_budget_not_deletable` | `null` | `DELETE` of the main budget of a flat |
| `budget_has_expenses` | `null` | `DELETE` of an additional budget that has at least one expense or repayment |
| `url_not_https` | `url` | The link of a document does not start with `https://` (`http:`, `javascript:`, `data:`, no scheme…) |

In the rest of this page, an error is written as its status and its code; a validation error
as `field: code`.

Errors shared by all protected routes: `not_authenticated` and `token_not_valid` (401).

Errors shared by the routes nested under `/flat/{flat_id}/` (create-invite, todo, task,
budget, expense). The permission `IsFlatMember` (`server/api/permissions.py`) runs before
every action, reads and writes alike:

| Case | Status | Code |
|---|---|---|
| The flat does not exist | 404 | `flat_not_found` |
| The flat exists but the user is not a member, or has no flat | 403 | `not_flat_member` |
| A parent named in the path (`{todo_id}`, `{budget_id}`) is not in this flat | 404 | `not_found` |

The rule behind these checks is in [Per-flat isolation](architecture.md#per-flat-isolation).

## Route list

All paths are relative to `/api/v1/`.

| Method | Path | Purpose | Auth |
|---|---|---|---|
| POST | `token/` | Log in | No |
| POST | `token/refresh/` | Get a new token pair | No |
| POST | `token/logout/` | Log out: blacklist a refresh token | No |
| POST | `user/` | Register | No |
| GET | `user/` | The current user, in a one-item array | Yes |
| GET, PUT, PATCH, DELETE | `user/{id}/` | Read, update, delete the current user | Yes |
| POST | `user/{id}/change-password/` | Change the password of the current user | Yes |
| POST | `flat/` | Create a flat | Yes |
| GET, PUT, PATCH | `flat/{id}/` | Read, update a flat | Yes |
| GET | `flat/{id}/users_with_expenses/` | Total expenses per flatmate, in the main budget | Yes |
| POST | `flat/{id}/leave/` | Leave the flat | Yes |
| POST | `flat/{flat_id}/create-invite/` | Create an invitation code | Yes |
| POST | `flat/{flat_id}/create-invite/many/` | Create several invitation codes | Yes |
| POST | `accept-invite/` | Join a flat with a code | Yes |
| POST | `profile-suggestion/` | Suggest a value for a list of the profile | Yes |
| GET, POST | `flat/{flat_id}/todo/` | List, create checklists | Yes |
| GET, PUT, PATCH, DELETE | `flat/{flat_id}/todo/{id}/` | One checklist | Yes |
| GET, POST | `flat/{flat_id}/todo/{todo_id}/task/` | List, create tasks | Yes |
| GET, PUT, PATCH, DELETE | `flat/{flat_id}/todo/{todo_id}/task/{id}/` | One task | Yes |
| POST | `flat/{flat_id}/todo/{todo_id}/task/delete-many/` | Delete several tasks | Yes |
| GET, POST | `flat/{flat_id}/budget/` | List, create budgets | Yes |
| GET, PUT, PATCH, DELETE | `flat/{flat_id}/budget/{id}/` | One budget | Yes |
| GET | `flat/{flat_id}/budget/{id}/users_with_expenses/` | Total expenses per flatmate, in one budget | Yes |
| POST | `flat/{flat_id}/budget/{budget_id}/expense/` | Create an expense | Yes |
| DELETE | `flat/{flat_id}/budget/{budget_id}/expense/{id}/` | Delete an expense | Yes |
| POST | `flat/{flat_id}/budget/{budget_id}/repayment/` | Record a repayment between two flatmates | Yes |
| DELETE | `flat/{flat_id}/budget/{budget_id}/repayment/{id}/` | Delete a repayment | Yes |
| GET, POST | `flat/{flat_id}/document/` | List, add links to the documents of the flat | Yes |
| GET, PUT, PATCH, DELETE | `flat/{flat_id}/document/{id}/` | One document link | Yes |

Outside `/api/v1/`, the Django admin site is served at `/admin/`.

## Authentication

Tokens are JSON Web Tokens issued by `djangorestframework-simplejwt`. The lifetimes come from
`SIMPLE_JWT` in `server/gobiloc/settings.py`:

```python
"ACCESS_TOKEN_LIFETIME": timedelta(minutes=15),
"REFRESH_TOKEN_LIFETIME": timedelta(days=30),
"ROTATE_REFRESH_TOKENS": True,
"BLACKLIST_AFTER_ROTATION": True,
"CHECK_REVOKE_TOKEN": True,
```

So an access token lasts 15 minutes and a refresh token 30 days. Because of
`CHECK_REVOKE_TOKEN`, both stop working before that when the password of the user changes.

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

The access token carries these claims: `user_id`, `username`, `avatar`, `flat_id` (`null` when the user
has no flat), plus the standard `token_type`, `exp`, `iat` and `jti`. `user_id` is a text (`"7"`); the client
turns it into a number when it reads the token.

Errors:

| Case | Status | Code |
|---|---|---|
| `email` or `password` missing | 400 | `validation_error`, with `email: required` (one entry per missing field) |
| Wrong credentials | 401 | `no_active_account` |
| Too many requests | 429 | `throttled`. See [Rate limits](#rate-limits) |

The e-mail is compared without case: it is trimmed and lower-cased before the check, as it is
at registration.

This route is rate limited, per address and per account. See [Rate limits](#rate-limits).

### POST /api/v1/token/refresh/

Exchange a refresh token for a new pair. No authentication.

Request:

| Field | Type | Required |
|---|---|---|
| `refresh` | string | Yes |

Response, 200: `access` and `refresh`. Because of `ROTATE_REFRESH_TOKENS`, the response holds a
new refresh token. Because of `BLACKLIST_AFTER_ROTATION`, the refresh token that was sent is
blacklisted and cannot be used again.

Errors: 400 (`refresh: required`) when `refresh` is missing, 401 (`token_not_valid`) when the
refresh token is invalid, expired or blacklisted, when it was issued before the password
changed, or when the account is deleted.

### POST /api/v1/token/logout/

Log out on the server: the refresh token that is sent goes to the blacklist and can no longer
be exchanged. No authentication: the refresh token itself is the proof.

Request:

| Field | Type | Required |
|---|---|---|
| `refresh` | string | Yes |

Response, 200, with an empty JSON object.

Errors: 400 (`refresh: required`) when `refresh` is missing, 401 (`token_not_valid`) when the
refresh token is invalid, expired or already blacklisted.

The access token is not revoked: it stays valid until it expires, 15 minutes at most. The
client calls this route when the user logs out, then deletes its stored tokens.

## Rate limits

Five limits protect the routes that accept guesses, and one the suggestion box of the
profile. They are declared in
`server/api/throttles.py`; the rates are `THROTTLE_RATES` in `server/gobiloc/settings.py`.

| Route | Counted per | Default | Environment variable |
|---|---|---|---|
| `POST token/` | Client address | 20 per minute | `THROTTLE_LOGIN_IP` |
| `POST token/` | Account (the `email` sent, lower-cased), from any address | 10 per hour | `THROTTLE_LOGIN_ACCOUNT` |
| `POST user/` | Client address | 10 per hour | `THROTTLE_REGISTER_IP` |
| `POST accept-invite/` | Client address | 20 per hour | `THROTTLE_ACCEPT_INVITE_IP` |
| `POST accept-invite/` | Logged-in user | 10 per hour | `THROTTLE_ACCEPT_INVITE_USER` |
| `POST profile-suggestion/` | Logged-in user | 5 per day | `THROTTLE_PROFILE_SUGGESTION_USER` |

Every request to the route counts, successful or not.

Over a limit, the response is 429 with a `Retry-After` header (seconds to wait) and the code
`throttled` (`suggestion_limit_reached` on `POST profile-suggestion/`).

A rate is written `<number>/<sec|min|hour|day>`, for example `20/min`. The other routes,
refresh and logout included, have no limit.

The counters live in Django's cache. With the default in-memory cache they are per process:
see [deployment.md](deployment.md#before-going-live). The test runner turns the limits off.

## Users

Viewset: `UserViewSet` (`server/api/views/user_view.py`). Serializer: `UserSerializer`.

User fields in responses:

| Field | Type | Notes |
|---|---|---|
| `username` | string | Unique, 150 characters at most |
| `email` | string | Unique |
| `date_joined` | datetime | Read only |
| `flat_share_id` | integer or `null` | Read only |
| `avatar` | `"avatar3"` or `"avatar5"` | One of the pictures shipped with the client. Default `"avatar3"` |
| `language` | `"fr"`, `"en"` or `null` | The language of the interface the user chose. `null`: no choice yet |
| `writing_style` | `"standard"`, `"inclusive"` or `null` | The writing style the user chose. `null`: no choice yet |
| `gender` | string or `null` | Optional, the user's own words, 50 characters at most |
| `pronouns` | string or `null` | Optional, the user's own words, 50 characters at most |
| `diet` | `"omnivore"`, `"flexitarian"`, `"vegetarian"`, `"vegan"`, `"pescatarian"`, `"other"` or `null` | Optional |
| `allergens` | array of allergen codes | Optional, `[]` when none is given. See below |
| `gender_hidden` | boolean | `true`: the flatmates do not get the gender. Default `true` |
| `pronouns_hidden`, `diet_hidden`, `allergens_hidden` | boolean | `true`: the flatmates do not get the item. Default `false` |
| `status` | `"do_not_disturb"`, `"away"` or `null` | Optional. `null`: no status, or an absence whose return date has passed |
| `away_until` | date (`YYYY-MM-DD`) or `null` | Optional: the last day of the absence. Kept only with the status `"away"` |

`language` and `writing_style` are the preferences of the account, so that a user finds them
on every device. They are `null` until the user chooses: the client then keeps what the
browser says (its cookies, then `Accept-Language`) instead of a default of the API. The API
stores them and does not use them yet. The values of `language` are the locales of the client
(`client/i18n/config.ts`), listed in `server/api/models/user_model.py`.

`gender`, `pronouns`, `diet`, `allergens`, `status` and `away_until` are the optional profile
data. Nothing is preselected: they are `null` (`[]` for `allergens`) until the user gives
them, and again once the user deletes them (an empty string does the same for `gender` and
`pronouns`). The lists of `diet`, `allergens` and `status` are in
`server/api/models/user_model.py`. The flatmates read them in the flat
([public profile](#the-public-profile-of-a-flatmate)), except the items the user hides with
`gender_hidden`, `pronouns_hidden`, `diet_hidden` or `allergens_hidden`; the status cannot be
hidden. Gender is hidden unless the user shows it (`gender_hidden` is `true` by default); the
other items are shown unless the user hides them.

**Allergens.** `allergens` holds codes of the 14 allergens of annex II of the EU
food-information regulation (1169/2011): `gluten` (cereals containing gluten), `crustaceans`,
`eggs`, `fish`, `peanuts`, `soybeans`, `milk`, `nuts` (tree nuts), `celery`, `mustard`,
`sesame`, `sulphites`, `lupin` and `molluscs`. The API stores each code once, in that order.

**A status that ends by itself.** With the status `"away"`, `away_until` is the last day of
the absence: the user is still away on that day, and from the day after the status reads as
`null` for the user and is left out for the flatmates, with its date. There is no scheduler:
the status is hidden when it is read, and the next `PATCH` or `PUT` of the user deletes it
from the database. The same goes for a return date in the past sent with the status `"away"`:
it is accepted and saves no status. Days are those of the server (UTC). A status without a
date, and `"do_not_disturb"`, stay until the user removes them. These
routes are the account of the current user: nobody else reads the flags, the e-mail or the
preferences.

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
| `language`, `writing_style` | string | No. The preferences of the account, as in the user fields |
| `gender`, `pronouns`, `diet`, `allergens` and their `_hidden` flags | | No. The optional profile data, as in the user fields |

The optional fields are validated like in an update of the user. A refused optional field
refuses the whole registration (400, no account): the client then registers again without
them and tells the user (`RegisterCard`), so that they never block an account.

Response, 201. The user is wrapped in a `user` key:

```json
{
  "user": {
    "username": "test",
    "email": "test@test.com",
    "date_joined": "2024-10-20T17:45:00.786275Z",
    "flat_share_id": null,
    "avatar": "avatar3",
    "language": null,
    "writing_style": null,
    "gender": null,
    "gender_hidden": true,
    "pronouns": null,
    "pronouns_hidden": false,
    "diet": null,
    "diet_hidden": false,
    "allergens": [],
    "allergens_hidden": false,
    "status": null,
    "away_until": null
  }
}
```

The e-mail is trimmed and stored in lower case.

Errors:

| Case | Status | `errors` (`field: code`) |
|---|---|---|
| Too many registrations from one address | 429 | None: the code is `throttled`. See [Rate limits](#rate-limits) |
| A field is missing | 400 | `username: required` |
| A field is an empty string | 400 | `username: blank` |
| Username already taken | 409 | `username: username_taken` |
| E-mail already taken | 409 | `email: email_taken` |
| Password rejected | 400 | `password:` one or more of the password codes below |

Password codes, from the four validators of `AUTH_PASSWORD_VALIDATORS`:
`password_too_similar` (to the username or the e-mail), `password_too_short` (fewer than 8
characters), `password_too_common` and `password_entirely_numeric`.

### GET /api/v1/user/

Returns an array with one item: the current user. A user never sees other users here.

### GET, PUT, PATCH, DELETE /api/v1/user/{id}/

Read, update or delete the current user. `{id}` must be the id of the current user: any
other id returns 404.

- `GET` returns the user fields, 200.
- `PATCH` takes any of `username`, `email`, `avatar`, `language`, `writing_style` and the
  profile fields (`gender`, `pronouns`, `diet`, `allergens`, their `_hidden` flags, `status`,
  `away_until`), and returns the user fields, 200. The e-mail is trimmed and lower-cased.
  `language`, `writing_style` and the profile data take one of their values or `null` (back
  to "no choice", or the item deleted).
- `away_until` is saved only with the status `"away"`: sent with another status or none, or
  left when the status changes, it becomes `null`, without an error.
- `DELETE` returns 204.

`password` cannot be changed here. A `PATCH` or `PUT` that holds `password` returns 400 with
`password: password_change_not_allowed`.

`PUT` needs `username` and `email`; `PATCH` takes either.

Other errors: 400 when the new username or e-mail is already taken by another user
(`username: username_taken`, `email: email_taken`), when `avatar`, `language`,
`writing_style`, `diet`, `status` or an item of `allergens` holds a value that is not in its
list (`language: invalid_choice`, `allergens.1: invalid_choice` for the second item), when `gender` or `pronouns` is longer than 50 characters
(`gender: max_length`), and when `away_until` is not a date (`away_until: invalid`).

`DELETE` removes the account and answers 204. The expenses it paid stay in the budget of the
flat, and so do their part of the expenses they shared and their repayments. The id is replaced by the
id of a placeholder, one per flat, and `username` is `null`. A flat left with no member is deleted, with
its checklists and budgets.

### POST /api/v1/user/{id}/change-password/

Change the password of the current user. `{id}` must be the id of the current user: any other
id returns 404.

Request:

| Field | Type | Required |
|---|---|---|
| `current_password` | string | Yes |
| `new_password` | string | Yes |

Response, 200: `access` and `refresh`, the tokens of a new session, as at login. The new
password is validated by the same rules as at registration, then hashed.

**Every token issued before the change is refused at once**, the one that sent this request
included: the other devices are logged out, and this one goes on with the tokens of the
answer.

Errors, all 400:

| Case | `errors` (`field: code`) |
|---|---|
| A field is missing | `new_password: required` |
| Wrong current password | `current_password: current_password_wrong` |
| New password rejected | `new_password:` one or more of the password codes listed under registration |

## Profile suggestions

Viewset: `ProfileSuggestionViewSet` (`server/api/views/profile_suggestion_view.py`).
Serializer: `ProfileSuggestionSerializer`. Design:
[design/profile-suggestions.md](design/profile-suggestions.md).

### POST /api/v1/profile-suggestion/

Send a suggestion for one of the lists of the profile: a diet or a food allergen to add, a
gender or pronouns to suggest. Any logged-in user, with or without a flat.

The suggestion is a note for the maintainers, who read it in the Django admin
(`/admin/api/profilesuggestion/`). It changes no list and no profile, it is saved without its
author, and no route gives it back: there is no `GET`, `PUT`, `PATCH` or `DELETE`.

Request:

| Field | Type | Required |
|---|---|---|
| `kind` | `"diet"`, `"allergen"`, `"gender"` or `"pronouns"` | Yes |
| `text` | string | Yes. One line, 100 characters at most; spaces around it are removed |
| `language` | `"fr"` or `"en"` | No. The language of the interface the suggestion was written in |

Response, 201: `kind`, `text` and `language` as saved.

Errors:

| Case | Status | Code |
|---|---|---|
| A field is missing, empty or not in its list | 400 | `validation_error`, with `kind: required`, `text: blank`, `kind: invalid_choice`, `language: invalid_choice` |
| `text` is longer than 100 characters | 400 | `validation_error`, with `text: max_length` |
| `text` holds a line break or another control character | 400 | `validation_error`, with `text: invalid` |
| More than 5 requests in a day by one user | 429 | `suggestion_limit_reached`. See [Rate limits](#rate-limits) |

## Flats

Viewset: `FlatShareViewSet` (`server/api/views/flat_share_view.py`). Serializer:
`FlatSerializer`. There is no route to list flats and none to delete a flat.

Flat fields in responses:

| Field | Type | Notes |
|---|---|---|
| `id` | integer | Read only |
| `name` | string | 50 characters at most |
| `description` | string or `null` | 255 characters at most |
| `users` | array of [public profiles](#the-public-profile-of-a-flatmate) | Read only |

```json
{
  "id": 21,
  "name": "Le Mordor",
  "description": null,
  "users": [
    { "id": 7, "username": "Patrick", "avatar": "avatar3" },
    { "id": 8, "username": "Bob", "avatar": "avatar5", "pronouns": "he/him", "diet": "vegan", "allergens": ["peanuts"], "status": "away", "away_until": "2027-01-03" }
  ]
}
```

### The public profile of a flatmate

What the members of a flat read about each other (`FlatmateSerializer`), the current user
included. It is read only, and it exists in the flat only: there is no route for one
flatmate, and `user/{id}/` answers 404 for any id but one's own. A user of another flat or
with no flat gets 404 on the flat, so nothing of its members.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | Always there |
| `username` | string | Always there |
| `avatar` | `"avatar3"` or `"avatar5"` | Always there: the picture the user chose, as in their own user fields |
| `gender`, `pronouns`, `diet` | string | Left out when the user has not given the item, or hides it (`<item>_hidden`). Gender is hidden by default |
| `allergens` | array of allergen codes | Left out when the list is empty, or hidden |
| `status` | `"do_not_disturb"` or `"away"` | Left out when the user has no status, or when the return date has passed. Cannot be hidden |
| `away_until` | date (`YYYY-MM-DD`) | Left out when there is none, or when it has passed |

A key that is left out is not sent at all (no `null`): a flatmate cannot tell a hidden item
from one that was never given. The e-mail, the preferences and the `_hidden` flags are never
in it.

### POST /api/v1/flat/

Create a flat. The current user becomes its first member.

Request:

| Field | Type | Required |
|---|---|---|
| `name` | string | Yes |
| `description` | string or `null` | No |
| `currency` | string | No. The currency of the budget created with the flat, one of the [supported currencies](#budgets). Default `"EUR"` |

Response, 201: the flat fields. `currency` is not one of them: it is a field of the budget
(`GET /flat/{id}/budget/`).

The `flat_id` claim of a token is written at login. Tokens issued before the flat was created
keep the old value, also after a refresh. `GET /user/` returns the current `flat_share_id`.

Errors:

| Case | Status | `errors` (`field: code`) |
|---|---|---|
| The user is already in a flat | 400 | `null: already_in_flat` |
| `name` missing | 400 | `name: required` |
| `name` empty | 400 | `name: blank` |
| `currency` is not a supported currency | 400 | `currency: invalid_choice` |

### GET /api/v1/flat/{id}/

Response, 200: the flat fields.

Error: 404 when the flat does not exist, or exists but the user is not a member.

### PUT, PATCH /api/v1/flat/{id}/

`PUT` needs `name`; `description` is optional. `PATCH` takes either or both.

Response, 200: the flat fields.

Errors: 404 as for `GET`, 400 on validation errors. A `currency` sent here returns 400 with
`currency: currency_not_changeable`: the currency is a field of the budget, changed with
`PATCH /flat/{flat_id}/budget/{id}/` while the budget has no expense.

### POST /api/v1/flat/{id}/leave/

The current user leaves the flat. No body. Answers 204; 404 when the user is not a member.

- The expenses of the user stay in the budget, with their name. Those they share stay shared by them.
- The invitations the user sent for this flat are deleted.
- When the last member leaves, the flat is deleted, with its checklists and budgets.

### GET /api/v1/flat/{id}/users_with_expenses/

Total amount of expenses per member of the flat **in its main budget**, ordered by user id.
The budgets of a flat can be in different currencies, so their amounts are never added: the
totals of any budget, the main one included, are at
[`flat/{flat_id}/budget/{id}/users_with_expenses/`](#get-apiv1flatflat_idbudgetidusers_with_expenses),
which the client uses.

Response, 200: an array.

| Field | Type | Notes |
|---|---|---|
| `id` | integer | User id |
| `username` | string | |
| `total_expenses` | number | Sum of the amounts this user paid in the main budget of this flat, in its currency. `0.0` when there is none |

```json
[
  { "id": 7, "username": "Patrick", "total_expenses": 50.0 },
  { "id": 8, "username": "Bob", "total_expenses": 0.0 }
]
```

`total_expenses` is always a JSON number, never a string. Expenses the user paid in another
flat or in an additional budget are not counted.

Error: 404 when the flat does not exist, or exists but the user is not a member.

## Invitations

Viewsets: `CreateInvitationViewSet` and `AcceptInvitationViewSet`
(`server/api/views/invitation_view.py`).

### POST /api/v1/flat/{flat_id}/create-invite/

Create an invitation code for the flat. No body. `{flat_id}` must be the flat of the current
user.

Response, 201:

| Field | Type | Notes |
|---|---|---|
| `invited_by` | string | The username of the user who created the invitation. The e-mail is not sent |
| `flat_share` | integer | Flat id |
| `code` | string | 20 URL-safe characters (letters, digits, `-` and `_`), from Python's `secrets` module |
| `created_at` | datetime | |
| `expires_at` | datetime | `created_at` plus 7 days |

```json
{
  "invited_by": "Patrick",
  "flat_share": 24,
  "code": "kJ3v9QxT_b7LmZp2Ra-W",
  "created_at": "2024-10-20T17:45:00.786275Z",
  "expires_at": "2024-10-27T17:45:00.786275Z"
}
```

A code can be used by any number of people until it expires. An expired code is refused and
deleted. Each call to this route also deletes all the expired invitations.

Errors:

| Case | Status | Code |
|---|---|---|
| The flat does not exist | 404 | `flat_not_found` |
| The user is not a member of this flat, or has no flat | 403 | `not_flat_member` |

### POST /api/v1/flat/{flat_id}/create-invite/many/

Create several invitation codes in one call, one per person to invite: all of them, or none if it
fails.

Request: `{"count": 3}`, 1 to 10. Response, 201: a list of invitations, with the fields above. The
errors are those of the route above, and `count: max_value`, `min_value`, `required` or `invalid`.

### POST /api/v1/accept-invite/

Join the flat of an invitation.

Request:

| Field | Type | Required |
|---|---|---|
| `invitation_code` | string | Yes |

Response, 200: the flat fields, as `GET /flat/{id}/` gives them, with the new member among the
`users`.

As for flat creation, tokens issued before keep their old `flat_id` claim.

This route is rate limited, per address and per user. See [Rate limits](#rate-limits).

Errors:

| Case | Status | `errors` (`field: code`) |
|---|---|---|
| The user is already in a flat | 400 | `null: already_in_flat` |
| No invitation with this code, or no code sent | 400 | `invitation_code: invitation_invalid` |
| The invitation is older than 7 days. It is deleted | 400 | `invitation_code: invitation_expired` |
| Too many requests | 429 | None: the code is `throttled`. See [Rate limits](#rate-limits) |

## Checklists (todo)

Viewset: `TodoViewSet` (`server/api/views/todo_view.py`). Serializer: `TodoSerializer`. The
client calls these "checklists"; the API calls them "todo".

Checklist fields in responses:

| Field | Type | Notes |
|---|---|---|
| `id` | integer | Read only |
| `name` | string | 50 characters at most |
| `category` | `"grocery"`, `"cleaning"`, `"shopping"`, `"tasklist"` or `"other"` | Default `"other"` |
| `tasks` | array of tasks | Read only. See [Tasks](#tasks) |
| `updated_at` | datetime | Read only, set on each save |

```json
{
  "id": 20,
  "name": "Courses",
  "category": "grocery",
  "tasks": [
    { "id": 1, "todo": 20, "content": "Tofu", "done": false },
    { "id": 2, "todo": 20, "content": "Patate", "done": true }
  ],
  "updated_at": "2024-10-20T17:45:00.786275Z"
}
```

The flat is not a field: it comes from `{flat_id}` in the path.

### GET /api/v1/flat/{flat_id}/todo/

Response, 200: an array of the checklists of the flat, each with its tasks. An empty array
when there is none.

Errors: the [shared errors](#errors) of the flat routes.

### POST /api/v1/flat/{flat_id}/todo/

Request:

| Field | Type | Required |
|---|---|---|
| `name` | string | Yes |
| `category` | string | No. `"other"` when left out |

Response, 201: the checklist fields, with an empty `tasks` array.

Errors: 400 when `name` is missing or empty, or `category` is not in the list
(`category: invalid_choice`), plus the shared errors of the flat routes.

### GET, PUT, PATCH, DELETE /api/v1/flat/{flat_id}/todo/{id}/

- `GET` returns the checklist with its tasks, 200.
- `PUT` needs `name`. `PATCH` takes `name`, `category` or both. Both return the checklist, 200.
- `DELETE` returns 204. The tasks of the checklist are deleted with it.

Errors: 404 when the checklist does not exist or belongs to another flat, plus the shared
errors of the flat routes.

## Tasks

Viewset: `TaskViewSet` (`server/api/views/task_view.py`). Serializer: `TaskSerializer`.

Task fields:

| Field | Type | Notes |
|---|---|---|
| `id` | integer | Read only |
| `todo` | integer | Read only. Id of the checklist, taken from `{todo_id}` in the path |
| `content` | string | 127 characters at most |
| `done` | boolean | `false` by default |

`todo` is never read from a request body: a value sent there is ignored. A task cannot be
moved to another checklist.

### GET /api/v1/flat/{flat_id}/todo/{todo_id}/task/

Response, 200: an array of the tasks of the checklist.

### POST /api/v1/flat/{flat_id}/todo/{todo_id}/task/

Request:

| Field | Type | Required |
|---|---|---|
| `content` | string | Yes |
| `done` | boolean | No |

Response, 201: the task fields.

Error: 400 when `content` is missing.

### GET, PUT, PATCH, DELETE /api/v1/flat/{flat_id}/todo/{todo_id}/task/{id}/

- `GET` returns the task, 200.
- `PUT` needs `content`. `PATCH` takes `content`, `done` or both, for example
  `{"done": true}`. Both return the task, 200.
- `DELETE` returns 204.

### POST /api/v1/flat/{flat_id}/todo/{todo_id}/task/delete-many/

Delete several tasks of the checklist in one call: all of them, or none if it fails.

Request: `{"ids": [12, 13]}`, 1 to 500 ids. Response, 204, no body.

An id that is not in this checklist is ignored: a flatmate may have deleted the task a moment
before, and a task of another checklist is never touched.

Errors for all the task routes, on top of the shared errors of the flat routes:

| Case | Status | Code |
|---|---|---|
| The checklist does not exist, or is not in this flat | 404 | `not_found` |
| The task does not exist in this checklist | 404 | `not_found` |
| `PATCH` with an empty body | 400 | `validation_error`, with `null: empty_body` |

## Budgets

Viewset: `BudgetViewSet` (`server/api/views/budget_view.py`). Serializer: `BudgetSerializer`.
A budget named "Budget commun" is created with each flat (`POST /api/v1/flat/`), in the
currency sent with the flat: it is the **main budget** of the flat. The members can open
**additional budgets**, each with its own currency, and delete them while they are empty.

**Main budget.** The main budget of a flat is its oldest budget (the lowest `id`); there is
no column for it. It can never be deleted, so it stays the same one for the life of the flat.
The design note is `docs/design/additional-budgets.md`.

Budget fields:

| Field | Type | Notes |
|---|---|---|
| `id` | integer | Read only |
| `name` | string | 100 characters at most |
| `flat_share` | integer | Read only. Flat id, taken from `{flat_id}` in the path |
| `currency` | string | The currency of every amount of the budget. Can be changed while the budget has neither expense nor repayment. Default `"EUR"` |
| `is_main` | boolean | Read only. `true` for the main budget of the flat, which cannot be deleted |
| `expenses` | array of expenses | Read only. See [Expenses](#expenses) |
| `repayments` | array of repayments | Read only. See [Repayments](#repayments) |
| `former_flatmates` | array | Read only. Who has left the flat and has an amount in this budget, ordered by id: `{"id": 8, "username": "carol"}`. `username` is `null` once the account has been deleted |

**Currencies.** `currency` is an ISO 4217 code. The supported currencies are the
European ones and the US and Canadian dollars: `EUR`, `GBP`, `CHF`, `SEK`, `NOK`, `DKK`, `PLN`,
`CZK`, `HUF`, `RON`, `USD` and `CAD`; the list is `CURRENCIES` in `server/api/currencies.py`,
and all of them have two decimals, like the amounts (`ISK`, which has none, is left out). The
currency of a budget can be changed while it has neither expense nor repayment. From the first
one on it is locked: they are numbers without a rate, so changing the currency would change what
they are worth, and one budget never mixes two currencies. The budgets that existed before the
field are in euros, and follow the same rule. The API stores and returns amounts as plain
numbers (`"30.00"`); the client formats them with the currency of the budget and the
conventions of the language of the reader.

### GET /api/v1/flat/{flat_id}/budget/

Response, 200: an array of the budgets of the flat, each with its expenses and repayments, oldest first: the
main budget is the first item.

Errors: the shared errors of the flat routes.

### POST /api/v1/flat/{flat_id}/budget/

Request:

| Field | Type | Required |
|---|---|---|
| `name` | string | Yes |
| `currency` | string | No. One of the supported currencies. Default `"EUR"` |

A `flat_share` or an `is_main` sent in the body is ignored. The new budget is an additional
budget, empty. Nothing limits the number of budgets of a flat, and two budgets can
have the same name.

Response, 201: the budget fields.

Errors: 400 when `name` is missing (`name: required`) or when `currency` is not a supported
currency (`currency: invalid_choice`), plus the shared errors of the flat routes.

### GET, PUT, PATCH, DELETE /api/v1/flat/{flat_id}/budget/{id}/

- `GET` returns the budget with its expenses and repayments, 200.
- `PUT` and `PATCH` take `name` and `currency`. Both return the budget, 200. The currency
  changes only while the budget has neither expense nor repayment: after, a `currency` that is not the
  one of the budget returns 400 with `currency: currency_not_changeable` (the same value is
  always accepted, so a `PUT` can send back what it read). A currency that is not supported
  returns `currency: invalid_choice`.
- `DELETE` deletes an additional budget that is empty, and returns 204. It is refused
  with 400 for the main budget (`null: main_budget_not_deletable`, whatever it holds) and for
  a budget that has at least one expense or repayment (`null: budget_has_expenses`): delete them
  first. Nothing is deleted when it is refused.

Errors: 404 when the budget does not exist or belongs to another flat, plus the shared errors
of the flat routes.

### GET /api/v1/flat/{flat_id}/budget/{id}/users_with_expenses/

Total amount of expenses per member of the flat in this budget, ordered by user id: what each
one paid, not what they owe (`shared_by` of each [expense](#expenses) says who shares it). The amounts are in the currency of the budget.

Response, 200: an array, with the fields of
[`flat/{id}/users_with_expenses/`](#get-apiv1flatidusers_with_expenses). Every member of the
flat is listed, with `0.0` when they paid nothing in this budget. Expenses of the other
budgets of the flat are not counted.

Errors: 404 when the budget does not exist or belongs to another flat, plus the shared errors
of the flat routes.

## Expenses

Viewset: `ExpenseViewSet` (`server/api/views/expense_view.py`). Serializer:
`ExpenseSerializer`. Only create and delete exist. Expenses are read through their budget.

Expense fields:

| Field | Type | Notes |
|---|---|---|
| `id` | integer | Read only |
| `budget` | integer | Read only. Budget id, taken from `{budget_id}` in the path |
| `description` | string | |
| `amount` | string | Decimal with 2 places, 10 digits at most, at least `0.01`, for example `"12.50"` |
| `user` | integer | Id of the user who paid. A member of the flat |
| `username` | string | Read only. Username of `user` |
| `shared_by` | array of integers | Ids of the people who share it, in equal parts. Always in the same order. Someone who has left the flat stays in it, and so does a deleted account, under the id of its placeholder (`former_flatmates` of the budget) |
| `date` | datetime | |

### POST /api/v1/flat/{flat_id}/budget/{budget_id}/expense/

Request:

| Field | Type | Required |
|---|---|---|
| `description` | string | Yes |
| `amount` | decimal | Yes. At least `0.01` |
| `date` | datetime | Yes |
| `user` | integer | No. The current user when left out |
| `shared_by` | array of integers | No. Every member of the flat when left out. The payer may be absent from it; an id sent twice counts once |

A `budget` sent in the body is ignored.

Response, 201: the expense fields.

Errors, on top of the shared errors of the flat routes:

| Case | Status | Code, or `errors` (`field: code`) |
|---|---|---|
| A required field is missing or invalid | 400 | One entry per field (`description: required`, `date: invalid`) |
| `amount` is zero or negative | 400 | `amount: min_value` |
| `user` is not a member of this flat | 400 | `user: payer_not_in_flat` |
| Someone of `shared_by` is not a member of this flat | 400 | `shared_by: sharer_not_in_flat` |
| `shared_by` is an empty list | 400 | `shared_by: invalid` |
| The budget does not exist, or is not in this flat | 404 | `not_found` |

### DELETE /api/v1/flat/{flat_id}/budget/{budget_id}/expense/{id}/

Any member of the flat can delete any expense, whoever paid it. Response, 204.

Errors, on top of the shared errors of the flat routes:

| Case | Status |
|---|---|
| The budget does not exist, or is not in this flat | 404 |
| The expense does not exist in this budget | 404 |

## Repayments

Viewset: `RepaymentViewSet` (`server/api/views/repayment_view.py`). Serializer:
`RepaymentSerializer`. What a flatmate gave back to another. Only create and delete exist, for
any member of the flat. Repayments are read through their budget.

It is not an expense: `users_with_expenses` does not count it. The client takes it into account in
the balances ([architecture.md](architecture.md#the-models-one-by-one)).

Repayment fields:

| Field | Type | Notes |
|---|---|---|
| `id` | integer | Read only |
| `budget` | integer | Read only. Budget id, taken from `{budget_id}` in the path |
| `payer`, `receiver` | integer or `null` | Ids of who gave and who received. `null` once the account is deleted |
| `payer_username`, `receiver_username` | string or `null` | Read only |
| `amount` | string | Decimal with 2 places, 10 digits at most, at least `0.01`, for example `"12.50"` |
| `date` | datetime | |

### POST /api/v1/flat/{flat_id}/budget/{budget_id}/repayment/

Request: `payer`, `receiver`, `amount` and `date`, all required. The payer and the receiver are two
members of the flat; the caller can be neither. A `budget` sent in the body is ignored.

Response, 201: the repayment fields.

Errors, on top of the shared errors of the flat routes:

| Case | Status | `errors` (`field: code`) |
|---|---|---|
| Someone is neither a member of the flat nor in the `former_flatmates` of this budget | 400 | `payer: payer_not_in_flat`, `receiver: receiver_not_in_flat` |
| The payer is the receiver | 400 | `receiver: repayment_to_oneself` |
| The amount is under `0.01` | 400 | `amount: min_value` |
| The budget does not exist, or is not in this flat | 404 | None |

### DELETE /api/v1/flat/{flat_id}/budget/{budget_id}/repayment/{id}/

Response, 204. 404 when the budget is not in this flat, or the repayment not in this budget.

## Not in the API

- **No Swagger or OpenAPI route.**
- **No password reset** (a forgotten password cannot be recovered).

## Documents

Viewset: `DocumentViewSet` (`server/api/views/document_view.py`). Serializer:
`DocumentSerializer`. Design: [design/flat-documents.md](design/flat-documents.md).

A document is a **link** to a file the flatmates keep in their own storage (a drive, a cloud
folder). Gobiloc stores the link, never the file, and the server never requests the link: it
does not know whether the address answers, nor who may open it.

Document fields in responses:

| Field | Type | Notes |
|---|---|---|
| `id` | integer | Read only |
| `title` | string | 100 characters at most |
| `category` | `"lease"`, `"inventory"`, `"insurance"`, `"bill"`, `"rules"` or `"other"` | Default `"other"` |
| `url` | string | An `https://` address, 2000 characters at most. See the rules below |
| `note` | string | 255 characters at most. `""` when there is none |
| `added_by` | `{id, username, has_left}` or `null` | Read only: who added the link. `has_left` is true once that person is no longer in the flat. `null` once they have deleted their account |
| `created_at`, `updated_at` | datetime | Read only |

```json
{
  "id": 3,
  "title": "Lease",
  "category": "lease",
  "url": "https://drive.example.com/file/d/abc123/view",
  "note": "Signed by everyone.",
  "added_by": { "id": 7, "username": "Patrick", "has_left": false },
  "created_at": "2026-12-20T17:45:00.786275Z",
  "updated_at": "2026-12-20T17:45:00.786275Z"
}
```

The flat is not a field: it comes from `{flat_id}` in the path. The author is the logged-in
user: a `flat_share` or an `added_by` sent in the body is ignored.

Any member of the flat can read, add, change and delete every document of the flat.

Rules for `url`:

- it starts with `https://` and names a host. Anything else (`http:`, `javascript:`, `data:`,
  `file:`, an address without a scheme) is refused with `url_not_https`;
- no space or control character, no backslash, no username or password before the host
  (`https://user@host/`), a port that is a number: refused with `invalid`;
- 2000 characters at most: `max_length`.

### GET /api/v1/flat/{flat_id}/document/

Response, 200: an array of the documents of the flat, ordered by category, then title. An
empty array when there is none.

Errors: the [shared errors](#errors) of the flat routes.

### POST /api/v1/flat/{flat_id}/document/

Request:

| Field | Type | Required |
|---|---|---|
| `title` | string | Yes |
| `url` | string | Yes |
| `category` | string | No. `"other"` when left out |
| `note` | string | No |

Response, 201: the document fields.

Errors, plus the shared errors of the flat routes:

| Case | Status | `errors` (`field: code`) |
|---|---|---|
| `title` or `url` missing, or empty | 400 | `title: required`, `url: blank` |
| The link does not start with `https://` | 400 | `url: url_not_https` |
| The link is malformed | 400 | `url: invalid` |
| A text is too long | 400 | `url: max_length` (also `title`, `note`) |
| Unknown category | 400 | `category: invalid_choice` |

### GET, PUT, PATCH, DELETE /api/v1/flat/{flat_id}/document/{id}/

- `GET` returns the document, 200.
- `PUT` needs `title` and `url`. `PATCH` takes any of `title`, `category`, `url`, `note`. Both
  return the document, 200, and keep `added_by`.
- `DELETE` returns 204.

A document of another flat answers 404 `not_found`.
