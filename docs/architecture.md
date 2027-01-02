# Architecture

Gobiloc has two parts that talk over HTTP:

- **`server/`**: a Django 5 project with Django REST Framework. It owns the data, in
  PostgreSQL, and exposes a JSON API under `/api/v1/`.
- **`client/`**: a Next.js 16 app (App Router, TypeScript). It runs in the browser and calls
  the API with a token.

```mermaid
flowchart LR
    Browser["Browser: Next.js client, port 3000"]
    API["Django REST API, port 8000"]
    DB[("PostgreSQL")]
    Browser -- "JSON + Bearer token" --> API
    API --> DB
```

This page covers the [data model](#data-model), [authentication](#authentication) and the
[per-flat isolation rule](#per-flat-isolation).

## Data model

The models are in `server/api/models/`, one file per model. They are the reference.

```mermaid
erDiagram
    FlatShare |o--o{ User : "has members"
    FlatShare ||--o{ Todo : "has"
    FlatShare ||--o{ Budget : "has"
    FlatShare ||--o{ Invitation : "has"
    FlatShare ||--o{ Document : "has"
    Todo ||--o{ Task : "contains"
    Budget ||--o{ Expense : "contains"
    User |o--o{ Expense : "paid"
    Expense ||--|{ ExpenseShare : "is shared by"
    User |o--o{ ExpenseShare : "shares"
    Budget ||--o{ Repayment : "contains"
    User |o--o{ Repayment : "gave"
    User |o--o{ Repayment : "received"
    User ||--o{ Invitation : "sent"
    User |o--o{ Document : "added"

    FlatShare {
        bigint id PK
        string name
        string description "nullable"
    }
    User {
        bigint id PK
        string email UK "the login"
        string username UK
        string password "hashed"
        string first_name
        string last_name
        string phone "nullable"
        bigint flat_share_id FK "nullable"
        string avatar
        string language "nullable"
        string writing_style "nullable"
        string gender "nullable, free text"
        string pronouns "nullable, free text"
        string diet "nullable, a choice"
        array allergens "codes of a closed list, empty by default"
        boolean gender_hidden "true by default"
        boolean pronouns_hidden
        boolean diet_hidden
        boolean allergens_hidden
        string status "nullable, a choice"
        date away_until "nullable"
        datetime date_joined
        datetime date_updated
    }
    Invitation {
        bigint id PK
        bigint invited_by_id FK
        bigint flat_share_id FK
        string code UK
        datetime created_at
    }
    Todo {
        bigint id PK
        bigint flat_share_id FK
        string name
        string category "a choice"
        datetime updated_at
    }
    Task {
        bigint id PK
        bigint todo_id FK
        string content
        boolean done
        datetime update_date
    }
    Budget {
        bigint id PK
        bigint flat_share_id FK
        string name
        string currency "ISO 4217, locked by the first amount"
    }
    Expense {
        bigint id PK
        bigint budget_id FK
        bigint user_id FK "nullable"
        string description
        decimal amount
        datetime date
    }
    ExpenseShare {
        bigint id PK
        bigint expense_id FK
        bigint user_id FK "nullable"
    }
    Repayment {
        bigint id PK
        bigint budget_id FK
        bigint payer_id FK "nullable"
        bigint receiver_id FK "nullable"
        decimal amount
        datetime date
    }
    Document {
        bigint id PK
        bigint flat_share_id FK
        bigint added_by_id FK "nullable"
        string title
        string category "a choice"
        string url "https only, never requested by the server"
        string note
        datetime created_at
        datetime updated_at
    }
```

### The models, one by one

| Model | File | What it is |
|---|---|---|
| `FlatShare` | `flat_share_model.py` | A flat. Everything else hangs from it |
| `User` | `user_model.py` | An account. Extends Django's `AbstractUser`, so it also has the usual Django fields (`is_staff`, `is_active`, `last_login`…) |
| `Invitation` | `invitation_model.py` | A code that lets another user join a flat |
| `ProfileSuggestion` | `profile_suggestion_model.py` | A value a user would like in a list of the profile. Linked to nothing, not even its author; read in the admin ([design](design/profile-suggestions.md)) |
| `Todo` | `todo_model.py` | A checklist of a flat, with a category of a closed list (`TodoCategory`) |
| `Task` | `task_model.py` | A line of a checklist |
| `Budget` | `budget_model.py` | A budget of a flat |
| `Expense` | `expense_model.py` | An amount paid by a user, in a budget |
| `ExpenseShare` | `expense_model.py` | One of the people who share an expense, in equal parts |
| `Repayment` | `repayment_model.py` | What a flatmate gave back to another, in a budget |
| `Document` | `document_model.py` | A link to a document of a flat, kept in a storage that is not Gobiloc |

Facts worth knowing:

- **A user is in one flat at most.** The link is a foreign key on `User` (`flat_share`), not
  a many-to-many table. It is empty for a new account.
- **The e-mail is the login.** `USERNAME_FIELD = "email"`. `username` still exists, is
  unique, and is the name shown to flatmates.
- **The profile data is optional and belongs to the user.** `gender`, `pronouns`, `diet`,
  `allergens`, `status` and `away_until` are columns of `User`, empty (`null`, or an empty
  list) until the user fills them and emptied the same way. Gender and pronouns are free
  text; diet, allergens and status are lists (`user_model.py`). `allergens` is a PostgreSQL
  array of codes (`ArrayField`), not a table: the list is closed (the 14 allergens of EU
  regulation 1169/2011), short, and never queried on its own. The members of the flat read them through the public profile of the
  flat's `users` ([api.md](api.md#the-public-profile-of-a-flatmate)), which leaves out what
  is empty and what the user hides (`gender_hidden`, true by default, `pronouns_hidden`,
  `diet_hidden`, `allergens_hidden`). The status "away" ends by itself the day after
  `away_until`: it is hidden at read time (`User.status_has_ended`) and deleted by the next
  update of the user, without a scheduler. The
  owner reads and writes everything on `user/{id}/`, and can give the hideable items when
  the account is created (the optional part of the registration form). Deleting the account deletes them with
  the row.
- **Deleting a flat** deletes its checklists, tasks, budgets, expenses, repayments and invitations
  (`CASCADE`), and its document links. Its users are kept, with an empty flat (`SET_NULL`).
- **Deleting a user** deletes the invitations they sent (`CASCADE`). Their document
  links stay, without their name (`SET_NULL`). Their expenses, their part of the expenses they shared
  and their repayments stay too, under a **placeholder** (`User.delete_account`): a new row of `User`
  without any personal data, that nobody can log in with (`is_placeholder`), one per flat. So the
  others can still settle with that person, two deleted accounts are not mixed up, and two flats
  cannot tell that it was the same person. The placeholders go with the flat.
- **An expense says who shares it** (`ExpenseShare`): everyone in the flat on the day it is added, or
  the people given. It never changes after, so a departure or an arrival does not touch the past
  ([study](design/leaving-a-flat.md#what-to-do-about-the-money)). The parts are equal and not
  stored: the client works them out.
- **A repayment is not an expense.** It moves the balances of two flatmates, and changes neither
  the total of the budget nor what each one paid. The client works out the balances
  (`client/utils/balance.ts`): what each one paid, less their part of the expenses they share, and
  the repayments. It shows the people who are in the flat today, then those who left and have not
  settled (`former_flatmates` of the budget). A flatmate can record their repayment.
- **A flat can have several budgets**: its main budget, created with it (the oldest one, no
  column says so) and never deleted, and additional budgets that the members open and delete
  while they are empty (`docs/design/additional-budgets.md`). There is no exchange rate, so
  totals and balances are given per budget, never across budgets.
- **A budget has one currency**, an ISO 4217 code of the list in `server/api/currencies.py`
  (`EUR` by default, and for the budgets that existed before the field). It is chosen when the
  budget is created (with the flat, for its first budget) and can be changed while the budget
  has neither expense nor repayment (the budget page of the client has the control). From the
  first one on the API refuses to change it: they are numbers without a rate.
- **`amount`** is a decimal with 10 digits, 2 of them after the point. The model has no lower
  bound; the serializer refuses anything under 0.01.
- **Invitations** have no expiry column. The view compares `created_at` to the current time,
  and refuses and deletes a code older than 7 days.
- **A document is a link, not a file.** `Document` holds a title, a category of a closed list
  (`DocumentCategory`), an `https://` address and a note. Gobiloc stores no file and the
  server never requests the address: `DocumentSerializer` checks its shape when it is written,
  and the browser of a flatmate opens it. Who can open the file is decided by the storage it
  is in. Any member of the flat can change or delete a link; the author (`added_by`) is kept
  for information, and emptied when the account is deleted
  ([design/flat-documents.md](design/flat-documents.md)).

All models are registered in the Django admin site (`server/api/admin.py`). Accounts use Django's own
page there (`UserAdmin`): a password can be set, never read, and the profile is not shown.

## Authentication

The API uses JSON Web Tokens (JWT) from `djangorestframework-simplejwt`.

### On the server

`REST_FRAMEWORK` in `server/gobiloc/settings.py` sets two defaults for every view:

- authentication: `JWTAuthentication`, which reads the header
  `Authorization: Bearer <access token>`;
- permission: `IsAuthenticated`.

Four routes are open without a token: registration (`POST /api/v1/user/`), login, refresh
and logout.

`server/gobiloc/urls.py` declares the three token routes:

| Route | View | Role |
|---|---|---|
| `POST /api/v1/token/` | `LoginView` (`server/api/views/token_view.py`) | Log in with `email` and `password`; returns `access` and `refresh` |
| `POST /api/v1/token/refresh/` | simplejwt's `TokenRefreshView`, with `RenewTokenSerializer` (`server/api/serializers/token_serializer.py`) | Exchange a refresh token for a new pair |
| `POST /api/v1/token/logout/` | simplejwt's `TokenBlacklistView` | Log out: blacklist the refresh token sent in the body |

`LoginView` lower-cases the e-mail before the check, as registration does. It adds
three claims to the token, next to the standard `user_id`: `username`, `avatar` and `flat_id`. The client
decodes them to know who is logged in and which flat to call.

The main values of `SIMPLE_JWT`, quoted from the settings:

```python
"ACCESS_TOKEN_LIFETIME": timedelta(minutes=15),
"REFRESH_TOKEN_LIFETIME": timedelta(days=30),
"ROTATE_REFRESH_TOKENS": True,
"BLACKLIST_AFTER_ROTATION": True,
"CHECK_REVOKE_TOKEN": True,
"ALGORITHM": "HS256",
"AUTH_HEADER_TYPES": ("Bearer",),
```

In plain words:

- An access token is valid for 15 minutes, a refresh token for 30 days. A user who does not
  open the app for 30 days logs in again.
- Each refresh returns a new refresh token (rotation), and the old one goes to a blacklist
  table (`rest_framework_simplejwt.token_blacklist` in `INSTALLED_APPS`).
- Tokens are signed with `HS256`. simplejwt signs with Django's `SECRET_KEY` by default, and
  the settings do not set another key.
- Logout puts the refresh token on the same blacklist. The access token stays valid until it
  expires, 15 minutes at most.
- A password change ends every session of the user at once. Each token holds a digest of the
  stored password (`CHECK_REVOKE_TOKEN`), compared at each request and at each refresh. The
  device that made the change gets new tokens in the answer. The same happens when an
  administrator changes the password, and when Django hashes it again at a login, after an
  update of Django that makes the hashes stronger.
- Login, registration and invitation acceptance are rate limited
  (`server/api/throttles.py`). The limits are listed in [api.md](api.md#rate-limits).

The flow:

```mermaid
sequenceDiagram
    participant C as Client
    participant A as API
    C->>A: POST /api/v1/token/ (email, password)
    A-->>C: 200 access + refresh
    C->>A: GET /api/v1/flat/1/todo/ (Authorization: Bearer access)
    A-->>C: 200 data
    Note over C,A: Later, the access token has expired
    C->>A: GET /api/v1/flat/1/todo/
    A-->>C: 401
    C->>A: POST /api/v1/token/refresh/ (refresh)
    A-->>C: 200 new access + new refresh
    C->>A: GET /api/v1/flat/1/todo/ (new access)
    A-->>C: 200 data
    Note over C,A: The user logs out
    C->>A: POST /api/v1/token/logout/ (refresh)
    A-->>C: 200, the refresh token is blacklisted
```

### On the client

| File | Role |
|---|---|
| `client/context/AuthContext.tsx` | `AuthProvider` wraps the whole app (`client/app/layout.tsx`). It holds the current user and provides `login`, `logoutUser` and `updateUser` (what the API has just answered) |
| `client/utils/auth/session.ts` | The stored session, and the only module that touches `localStorage`: `getAuthToken`, `getRefreshToken`, `saveTokens`, `saveSession`, `saveUser`, `getFlatId`, `restoreSession`, `removeStoredSession`, `clearSession` |
| `client/utils/auth/useAuth.ts` | Hook that returns the user, `isAuthenticated` and the functions of the context. Components use it, never `useContext(AuthContext)` |
| `client/utils/auth/withAuth.tsx` | Wrapper for a page: a logged-out visitor is sent to `/login` |
| `client/api/services/authService.ts` | `login` (asks for the tokens) and `logout` (revokes the refresh token) |
| `client/utils/api.ts` | The two Axios clients, which add the token to each request, and `apiPublicClient`, without a token, for the login |

**Storing the tokens.** At login, `login` posts the form to `/api/v1/token/` (`authService.ts`),
then `saveSession` (`session.ts`) writes to the browser's `localStorage`:

| Key | Content |
|---|---|
| `authTokens` | `{"access": "…", "refresh": "…"}` |
| `user` | The decoded access token: `user_id`, `username`, `flat_id`, `exp`… |

Nothing else is kept there. [design/browser-storage.md](design/browser-storage.md) lists
everything the app stores in the browser (these two keys, the two cookies below, one flag in
`sessionStorage`) and why.

**Logging out.** `logoutUser` posts the refresh token to `/api/v1/token/logout/`, without
waiting for the answer, then removes the stored session (`removeStoredSession` in
`session.ts`: the two keys and the `sessionStorage` flag of the account settings) and goes
to `/login`. The local logout happens even when that request fails.

**Sending the token.** Both Axios clients have a request interceptor that reads the access
token from `localStorage` and sets `Authorization: Bearer <token>`.

**Refreshing.** Both clients have a response interceptor. On a 401, it posts the refresh
token to `/api/v1/token/refresh/`, saves the new pair, and replays the request once. Requests
that fail together share one refresh. If the refresh is refused, the stored session is
removed and the browser goes back to `/login`.

**Two clients, one module.** `client/utils/api.ts` exports `apiClient`, with the base URL
`/api/v1`, and `apiFlatClient`, with the base URL `/api/v1/flat/<flat_id>`, so the services
write short paths such as `/todo/`. The flat id is read from the stored user each time a
request is sent. The address of the server comes from `NEXT_PUBLIC_API_URL`.

**One cache for the pages.** What a page reads from the API goes in a cache shared by all
(TanStack Query, `client/context/QueryProvider.tsx`), so the next page shows it without a call. Each
thing read is described once in `client/api/queries.ts`; the data of a flat has the flat id in its
key. Data is fresh for 30 seconds; after that it is still shown, and read again when a page opens
or when the user comes back to the app. The cache is in memory only: it is emptied at login and
logout, and never written on the device.
[audit/2026-12-api-calls.md](audit/2026-12-api-calls.md) has the reasons and the measures.

**An app one can install.** `client/app/manifest.ts` gives the browser the name, the colours and
the icons; there is no service worker, so nothing works without a network. The icons
(`client/public/icons/`, and `client/app/apple-icon.png` for the iPhone) are the "G" of the logo at
62% of the height, on the yellow gradient of the header (`#fef08a` to `#fbbf24`): the margin lets
Android cut them in a circle. The frame of the page (`AppShell` and what it holds) keeps the
content away from the notch and the home bar with `env(safe-area-inset-*)`. `InstallHelp`, on the
profile page, says how to install; CSS hides it in the installed app. An installed app belongs to
its address: changing the address means installing again.

**Waiting for an API that starts.** A host may stop the API when nobody uses the app; it then
needs about a minute to start, and a request sent meanwhile gets its answer late, not an
error. The three clients are built by `createWaitingClient` (`client/utils/api.ts`), which
tells `client/utils/apiWait.ts` when a request is sent and when it ends. That module holds the
three delays, as constants:

| Constant | Value | Effect |
|---|---|---|
| `WAKE_UP_NOTICE_DELAY_MS` | 4 s | A request with no answer after this delay shows the notice "Gobiloc is waking up…" (`common.wakeUp`) |
| `WAKE_UP_NOTICE_MIN_DISPLAY_MS` | 2 s | Once shown, the notice stays at least this long. It sits above the page: the page shows its content as soon as the answer comes |
| `API_TIMEOUT_MS` | 90 s | The timeout of the clients. The request fails like any request with no answer, with the message the app already has for it (the fallback of the service, `loginServerUnreachable` at login, `serverUnreachable` from `handleError`), and the notice leaves at once |

`WakeUpNotice` (`client/app/components/common/`) shows the notice in a
`role="status"` region. It is mounted once, in `AppShell`: pages and forms do nothing for it,
and a request is never sent twice. Not covered: the refresh of the token, which follows an
answer of the API, and the client's own start on a host that stops it too (nothing is shown
before the first page).

**After a reload.** `AuthContext.tsx` restores the user from `localStorage` when the page
loads (`restoreSession`), as long as the refresh token is not expired. The `withAuth` wrapper
waits for that before it redirects, and it is the only page protection: there is no Next.js
middleware.

**Language and writing style.** For a logged-in user the account is the source of truth
(`language`, `writing_style`); the `locale` and `writing` cookies, which the server layout
reads to render the pages, are its copy. `AuthContext.tsx` reads the user (`GET /user/`) and
copies the choices to the cookies at login, and once per browser session when a stored session
is restored ([i18n.md](i18n.md), "In the account").

A current limit:

- Tokens in `localStorage` can be read by any script that runs in the page. The shorter
  lifetimes limit what a stolen token is worth; they do not remove the problem.
  [design/browser-storage.md](design/browser-storage.md) proposes an `HttpOnly` cookie for
  the refresh token.

## Per-flat isolation

This is the central rule of the application.

> Every route under `/flat/<id>/` must check that the user belongs to that flat, on reads
> **and** on writes. A user must never read, create, change or delete anything in a flat
> they are not a member of.

"Belongs to" means `request.user.flat_share` is the flat of the URL. The rule covers the flat
itself and everything nested under it: invitations, checklists, tasks, budgets, expenses,
document links. It
also covers ids sent in a request body: a user named in the body must be in the flat of the
URL, and the flat, the checklist and the budget are never read from the body.

### How it is enforced

One permission class does the membership check: `IsFlatMember`, in
`server/api/permissions.py`. Django REST Framework runs permissions before every action, so
the check covers list, read, create, update and delete alike.

For a request to `/flat/<flat_pk>/…`, `IsFlatMember` answers:

| Case | Answer |
|---|---|
| No valid token | 401 (from `IsAuthenticated`, listed first) |
| The flat does not exist | 404 |
| The user is not a member of the flat, or has no flat | 403 |
| The user is a member | The view runs |

Every viewset nested under a flat declares
`permission_classes = [IsAuthenticated, IsFlatMember]`:

| Routes | Viewset | On top of the permission |
|---|---|---|
| `/flat/<id>/create-invite/` | `CreateInvitationViewSet` | The invitation is created for the flat of the user |
| `/flat/<id>/todo/…` | `TodoViewSet` | The queryset holds the checklists of this flat only. On create, the flat comes from the URL |
| `/flat/<id>/todo/<id>/task/…` | `TaskViewSet` | `get_todo` loads the checklist of the URL **in this flat**, or answers 404. On create, the checklist comes from the URL |
| `/flat/<id>/budget/…` | `BudgetViewSet` | The queryset holds the budgets of this flat only. On create, the flat comes from the URL |
| `/flat/<id>/document/…` | `DocumentViewSet` | The queryset holds the document links of this flat only. On create, the flat comes from the URL and the author is the user |
| `/flat/<id>/budget/<id>/expense/…`, `…/repayment/…` | `ExpenseViewSet`, `RepaymentViewSet` | `BudgetItemMixin.get_budget` loads the budget of the URL **in this flat**, or answers 404. On create, the budget comes from the URL |

Two routes do not use the permission, because their id is the flat itself and not a prefix:
`/flat/<id>/` and `/flat/<id>/users_with_expenses/`. `FlatShareViewSet.get_queryset` only
returns the flat the user is in, so another flat answers 404.

The serializers close the other door, the request body:

- `flat_share` (budget), `todo` (task) and `budget` (expense) are read-only. A value sent in
  the body is ignored; the view sets them from the URL.
- The payer of an expense (`user`) may come from the body, and `ExpenseSerializer` checks
  that this user is a member of the flat of the URL. Left out, it is the logged-in user. The same
  goes for the people who share it (`shared_by`); left out, they are all the members. A repayment
  also accepts someone who left the flat, when the budget names them (`User.has_amount_in`).

The tests for this rule are in `server/api/tests/flat_share/test_flat_isolation.py`,
`server/api/tests/budget/test_expense_rules.py`, `test_expense_shares.py` next to it, and `server/api/tests/todo/test_task_rules.py`.
`make -C server probe` replays, on every route under
`/flat/<id>/`, each method as a member of another flat, and lists any route that answers.

### Why a permission class

The check used to live in each `get_queryset`. Django REST Framework calls `get_queryset` to
list, read, update and delete, but not to create, so creations were not checked. That was
finding S1 of the [first audit](audit/2026-12-security-and-upgrade.md), closed by
[issue #88](https://github.com/elsacatoire/Gobiloc/issues/88). Do not move the check back
into a queryset.

### When you add a route

A new route under `/flat/<id>/` must:

1. declare `permission_classes = [IsAuthenticated, IsFlatMember]`;
2. take the flat, and any parent object, from the URL, and load a parent with the flat as a
   filter (as `get_todo` and `get_budget` do), so that a parent of another flat answers 404;
3. make the fields that name the flat or the parent read-only in the serializer, and
   validate against the flat any other id that comes from the body;
4. come with a test for the case "member of another flat", for each method, and show no
   `OPEN` line in `make -C server probe`.
