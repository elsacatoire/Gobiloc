# Architecture

Gobiloc has two parts that talk over HTTP:

- **`server/`**: a Django 5 project with Django REST Framework. It owns the data, in
  PostgreSQL, and exposes a JSON API under `/api/v1/`.
- **`client/`**: a Next.js 14 app (App Router, TypeScript). It runs in the browser and calls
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

`DiagrammeBDD.drawio`, at the root of the repository, is an older diagram. Its boxes are
named Person, Student, Professor and Address, not after the Gobiloc tables. Do not rely on it.

```mermaid
erDiagram
    FlatShare |o--o{ User : "has members"
    FlatShare ||--o{ Todo : "has"
    FlatShare ||--o{ Budget : "has"
    FlatShare ||--o{ Invitation : "has"
    Category |o--o{ Todo : "labels"
    Todo ||--o{ Task : "contains"
    Budget ||--o{ Expense : "contains"
    User ||--o{ Expense : "paid"
    User ||--o{ Invitation : "sent"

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
    Category {
        bigint id PK
        string name
    }
    Todo {
        bigint id PK
        bigint flat_share_id FK
        bigint category_id FK "nullable"
        string name
        datetime updateDate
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
    }
    Expense {
        bigint id PK
        bigint budget_id FK
        bigint user_id FK
        string description
        decimal amount
        datetime date
    }
```

### The models, one by one

| Model | File | What it is |
|---|---|---|
| `FlatShare` | `flat_share_model.py` | A flat. Everything else hangs from it |
| `User` | `user_model.py` | An account. Extends Django's `AbstractUser`, so it also has the usual Django fields (`is_staff`, `is_active`, `last_login`…) |
| `Invitation` | `invitation_model.py` | A code that lets another user join a flat |
| `Todo` | `todo_model.py` | A checklist of a flat |
| `Task` | `task_model.py` | A line of a checklist |
| `Category` | `category_model.py` | A label for checklists |
| `Budget` | `budget_model.py` | A budget of a flat |
| `Expense` | `expense_model.py` | An amount paid by a user, in a budget |

Facts worth knowing:

- **A user is in one flat at most.** The link is a foreign key on `User` (`flat_share`), not
  a many-to-many table. It is empty for a new account.
- **The e-mail is the login.** `USERNAME_FIELD = "email"`. `username` still exists, is
  unique, and is the name shown to flatmates.
- **Deleting a flat** deletes its checklists, tasks, budgets, expenses and invitations
  (`CASCADE`). Its users are kept, with an empty flat (`SET_NULL`).
- **Deleting a user** deletes the expenses and invitations of that user (`CASCADE`).
- **Deleting a category** keeps its checklists, with an empty category (`SET_NULL`).
- **A flat can have several budgets** in the database. The client uses the first one only.
- **`amount`** is a decimal with 10 digits, 2 of them after the point. Nothing in the model
  forbids a negative amount.
- **Invitations** have no expiry column. The view compares `created_at` to the current time
  and refuses a code older than 7 days.
- **Field names are not uniform**: `Todo.updateDate` is in camel case, `Task.update_date` in
  snake case. The API exposes them as they are.

All models are registered in the Django admin site (`server/api/admin.py`).

## Authentication

The API uses JSON Web Tokens (JWT) from `djangorestframework-simplejwt`.

### On the server

`REST_FRAMEWORK` in `server/gobiloc/settings.py` sets two defaults for every view:

- authentication: `JWTAuthentication`, which reads the header
  `Authorization: Bearer <access token>`;
- permission: `IsAuthenticated`.

Three routes are open without a token: registration (`POST /api/v1/user/`), login and
refresh.

`server/gobiloc/urls.py` declares the two token routes:

| Route | View | Role |
|---|---|---|
| `POST /api/v1/token/` | `MyTokenObtainPairView` (`server/api/views/token_view.py`) | Log in with `email` and `password`; returns `access` and `refresh` |
| `POST /api/v1/token/refresh/` | simplejwt's `TokenRefreshView` | Exchange a refresh token for a new pair |

`MyTokenObtainPairView` adds two claims to the token, next to the standard `user_id`:
`username` and `flat_id`. The client decodes them to know who is logged in and which flat to
call.

The main values of `SIMPLE_JWT`, quoted from the settings:

```python
"ACCESS_TOKEN_LIFETIME": timedelta(hours=20),
"REFRESH_TOKEN_LIFETIME": timedelta(days=90),
"ROTATE_REFRESH_TOKENS": True,
"BLACKLIST_AFTER_ROTATION": True,
"ALGORITHM": "HS256",
"AUTH_HEADER_TYPES": ("Bearer",),
```

In plain words:

- An access token is valid for 20 hours, a refresh token for 90 days.
- Each refresh returns a new refresh token (rotation), and the old one goes to a blacklist
  table (`rest_framework_simplejwt.token_blacklist` in `INSTALLED_APPS`).
- Tokens are signed with `HS256`. simplejwt signs with Django's `SECRET_KEY` by default, and
  the settings do not set another key.
- There is no logout route. Nothing blacklists a refresh token when a user logs out.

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
```

### On the client

| File | Role |
|---|---|
| `client/context/AuthContext.tsx` | `AuthProvider` wraps the whole app (`client/app/layout.tsx`). It holds the current user and provides `loginUser`, `logoutUser` and `refreshUserData` |
| `client/utils/auth/authUtils.ts` | `getAuthToken`, `getRefreshToken`, `saveTokens`: read and write the tokens |
| `client/utils/auth/useAuth.ts` | Hook that returns the user and `isAuthenticated` |
| `client/utils/auth/isAuth.tsx` | Wrapper for a page: a logged-out visitor is sent to `/login` |
| `client/utils/api.ts`, `client/utils/apiFlat.ts` | Axios clients that add the token to each request |

**Storing the tokens.** At login, `loginUser` posts the form to `/api/v1/token/`, then writes
to the browser's `localStorage`:

| Key | Content |
|---|---|
| `authTokens` | `{"access": "…", "refresh": "…"}` |
| `user` | The decoded access token: `user_id`, `username`, `flat_id`, `exp`… |

The home page also stores the list of flatmates under `flatmates`. Logout removes the three
keys and goes to `/login`.

**Sending the token.** Both Axios clients have a request interceptor that reads the access
token from `localStorage` and sets `Authorization: Bearer <token>`.

**Refreshing.** Both clients have a response interceptor. On a 401, it posts the refresh
token to `/api/v1/token/refresh/`, saves the new pair, and replays the request once. If the
refresh fails, it removes `authTokens`.

**Two clients.** `api.ts` has the base URL `/api/v1`. `apiFlat.ts` has the base URL
`/api/v1/flat/<flat_id>/`, with the `flat_id` of the stored user, so the services write short
paths such as `/todo/`.

Current limits, all tracked in the [audit](audit/AUDIT.md):

- The API address `http://localhost:8000` is written in the code (finding C2).
- `apiFlat.ts` computes its base URL once, when the module loads (C3).
- The logged-in user lives in React state only: the code that restores it from
  `localStorage` is commented out in `AuthContext.tsx`, so a page reload asks for a new
  login (C4).
- `client/app/_middleware.ts` is not run by Next.js, which expects `middleware.ts` at the
  root of the project. Page protection relies on `isAuth` (C8).
- Tokens in `localStorage` can be read by any script that runs in the page (C9).

## Per-flat isolation

This is the central rule of the application.

> Every route under `/flat/<id>/` must check that the user belongs to that flat, on reads
> **and** on writes. A user must never read, create, change or delete anything in a flat
> they are not a member of.

"Belongs to" means `request.user.flat_share` is the flat of the URL. The rule covers the flat
itself and everything nested under it: invitations, checklists, tasks, budgets, expenses. It
also covers ids sent in a request body: a checklist, a budget or a user named in the body
must be in the flat of the URL.

### Where the check is today

| Routes | Where the membership check is |
|---|---|
| `/flat/<id>/`, `/flat/<id>/users_with_expenses/` | `FlatShareViewSet.get_queryset` only returns flats the user is in. Another flat gives 404 |
| `/flat/<id>/todo/…` | `TodoViewSet.get_queryset` raises 403 when the user is not in the flat |
| `/flat/<id>/todo/<id>/task/…` | `TaskViewSet.get_queryset` also checks that the checklist is in the flat |
| `/flat/<id>/budget/…` | `BudgetViewSet.get_queryset` |
| `/flat/<id>/budget/<id>/expense/…` | `ExpenseViewSet.get_queryset` also checks that the budget is in the flat |
| `/flat/<id>/create-invite/` | The view uses the flat of the user and ignores the id of the URL |

### The gap

The rule above is the target, not the current state. The check lives in `get_queryset`, and
Django REST Framework calls `get_queryset` to list, read, update and delete, but not to
create. So reads are protected, and creations under `/flat/<id>/` are not checked against
membership yet. The values sent in request bodies are not checked against the flat either.
This is finding S1 of the [audit](audit/AUDIT.md), tracked in
[issue #88](https://github.com/elsacatoire/Gobiloc/issues/88). Do not deploy the application
before it is closed.

### When you add a route

Until issue #88 brings a shared permission class, a new route under `/flat/<id>/` must:

1. check membership for every action, `create` included, not only in `get_queryset`;
2. take the flat, and any parent object, from the URL, not from the request body;
3. come with a test for the case "member of another flat", for each method.
