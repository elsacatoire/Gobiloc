# Getting started

How to run Gobiloc on your machine, the commands you will use, and where things are in the
repository.

## What you need

- **Python 3.11 or 3.12.** CI and the Docker image use 3.11. `server/Makefile` picks
  `python3.11` first, then `python3.12`, then `python3`.
- **Node 24** and `npm`. This is the version CI uses.
- **`make`.**
- **PostgreSQL.** Either one that already runs on your machine, or Docker: `make dev` starts
  a PostgreSQL 16.2 container when no database answers.

## Set up, step by step

Run every command from the root of the repository.

### 1. Create the backend settings file

```bash
cp server/.env.example server/.env
```

Open `server/.env` and fill it in.

| Variable | What it is |
|---|---|
| `SECRET_KEY` | The Django secret key. Any long random string. Use a different one in each environment |
| `DEBUG` | Debug mode. Set it to `True` on your machine: it is `False` by default, and then the server redirects every request to HTTPS |
| `ALLOWED_HOSTS` | Host names the API answers to, separated by commas. Optional: `localhost,127.0.0.1` by default |
| `CORS_ALLOWED_ORIGINS` | Origins of the clients allowed to call the API, separated by commas. Optional: `http://localhost:3000` by default |
| `DB_NAME` | Name of the PostgreSQL database |
| `DB_USER` | PostgreSQL user |
| `DB_PASSWORD` | Password of that user |
| `DB_HOST` | Host of the database, `localhost` on your machine |
| `DB_PORT` | Port of the database, usually `5432` |

`SECRET_KEY` and the five `DB_` variables are required: the backend does not start when one
is missing. The file also lists optional `THROTTLE_` variables for the rate limits; leave them
commented out. All the variables are described in
[deployment.md](deployment.md#environment-variables).

`server/.env` is ignored by git. Never commit it.

If you let `make dev` start the database with Docker, the container is created with the user
and password of `server/.env`, and its database is named `gobiloc`. Set `DB_NAME` to
`gobiloc` in that case.

The client needs no settings file for local work: `client/.env.development` sets
`NEXT_PUBLIC_API_URL` to `http://localhost:8000`. To use another server, copy
`client/.env.example` to `client/.env.local` and set the address there.

### 2. Install the dependencies

```bash
make install
```

This creates the virtual environment `server/.venv`, installs
`server/requirements-dev.txt` in it, and runs `npm ci` in `client/`.

### 3. Start everything

```bash
make dev
```

This does three things, in order:

1. **Database.** It checks whether something listens on `DB_HOST:DB_PORT`. If not, it starts
   the `db` service of `compose.yaml` with Docker.
2. **Migrations.** It waits for the database, then runs `manage.py migrate`.
3. **Servers.** It starts the API and the client together. Stop both with `Ctrl+C`.

To run everything in Docker instead, without Python or Node on your machine, skip steps 1 to
3 and run `docker compose up --build`: see [deployment.md](deployment.md#docker).

### 4. Create an administrator

In a second terminal:

```bash
server/.venv/bin/python server/manage.py createsuperuser
```

The command asks for an e-mail, a username and a password. The e-mail is the login.

### 5. Open the app

| URL | What |
|---|---|
| <http://localhost:3000> | The client |
| <http://localhost:8000/api/v1/> | Base of the API. See [api.md](api.md) |
| <http://localhost:8000/admin/> | The Django admin site. Log in with the administrator |

### 6. Create the first data

The quick way is the demo data: two flats and four accounts, with a checklist and a budget
in the first flat. Choose one password for the four accounts and pass it in the shell:

```bash
DEMO_PASSWORD=<your password> make -C server seed
```

The accounts are `alice@demo.gobiloc.test` and `bob@demo.gobiloc.test` (Demo flat A),
`carol@demo.gobiloc.test` (Demo flat B) and `dave@demo.gobiloc.test`, who has no flat (each
run takes him out of the flat he joined since). The command can be run again, and refuses to
run when `DEBUG` is off.

To build your own data instead: a new account has no flat, and some data cannot be created
from the client yet. Use the admin site, or the API, for these:

- **A flat.** A user without a flat can create one, with an invitation link for each flatmate
  named in the form, or join one with an invitation link or code, from the home page.
- **A budget.** A flat created through the API gets its budget ("Budget commun"). A flat
  created in the admin does not: add a "Budget" for it there.
- **Categories.** No migration creates the `Category` rows. The client maps the category ids
  1 to 5 to fixed names (`client/app/enums/ChecklistCategoryEnum.ts`). Create those rows in
  the admin if you want checklists with a category.

The client reads the flat id from the token at login. After you change the flat of a user in
the admin, log out and log in again.

## Commands

Three entry points, from the root:

| Command | What it does |
|---|---|
| `make dev` | Database, migrations, then the API on port 8000 and the client on port 3000 |
| `make check` | Every check CI runs: backend first, then client |
| `make help` | Lists the targets of the root `Makefile` |

The full lists are not copied here: each tool prints its own.

- **Root** (`Makefile`): `make help`.
- **Backend** (`server/Makefile`): `make -C server help`. Run a target as
  `make -C server <target>`, or as `make <target>` from `server/`. `make check-server` runs
  its `check` target.
- **Client** (`client/package.json`, `scripts`): run a script as
  `npm --prefix client run <script>`, or as `npm run <script>` from `client/`.
  `make check-client` runs its `check` script.

The backend tests need the database of `server/.env`. Other Django commands go through the
virtual environment, for example `server/.venv/bin/python server/manage.py makemigrations`.

## Pre-commit

Ruff can run on each commit. The configuration is in `server/`, not at the root, so install
the hook with its path:

```bash
server/.venv/bin/pre-commit install --config server/.pre-commit-config.yaml
```

The hooks only look at files under `server/`: YAML check, end-of-file and trailing whitespace
fixes (migrations excluded), then Ruff lint with fixes and Ruff format. There is no hook for
the client: run `npm --prefix client run format` before you commit.

## Where things are

This is the one detailed map of the repository: `README.md` and `CLAUDE.md` link here. When a
folder or a file of this list moves, change it here.

### Root

| Path | Content |
|---|---|
| `client/` | The Next.js 16 client |
| `server/` | The Django project |
| `e2e/` | The end-to-end tests (Playwright), against a running app: the scenarios (`make e2e`) and the screenshots of the main pages (`make e2e-visual`). See [its README](../e2e/README.md) |
| `docs/` | This documentation. [Its index](README.md) lists the pages |
| `Makefile` | The entry points: `make help` |
| `compose.yaml`, `compose.db-port.yaml`, `.env.example` | The Docker development stack and its optional variables. See [deployment.md](deployment.md#docker) |
| `docker/`, `client/compose.yaml`, `server/compose.yaml` | Older Docker files that the root `compose.yaml` does not use. Whether they stay is [issue #110](https://github.com/elsacatoire/Gobiloc/issues/110) |
| `.github/workflows/ci.yml`, `.github/dependabot.yml` | The checks run on each pull request, and the dependency updates. See [deployment.md](deployment.md#ci) |
| `CLAUDE.md`, `.claude/` | Instructions for Claude Code: rules (`rules/`), lessons (`rules/lessons/`), skills (`skills/`) |

### Backend: `server/`

| Path | Content |
|---|---|
| `server/Makefile` | The backend targets: `make -C server help` |
| `server/gobiloc/settings.py` | Django settings. Reads `server/.env` |
| `server/gobiloc/test_runner.py` | Test runner that turns the rate limits off during tests |
| `server/gobiloc/urls.py` | All the routes of the API, under `api/v1/` |
| `server/api/models/` | One file per model (`<name>_model.py`), re-exported by `__init__.py`. See [architecture.md](architecture.md#data-model) |
| `server/api/serializers/` | One file per serializer (`<name>_serializer.py`): the JSON shape of each resource |
| `server/api/views/` | One file per viewset (`<name>_view.py`): the behaviour of each route |
| `server/api/permissions.py` | `IsFlatMember`, the membership check of every route under `/flat/<id>/` |
| `server/api/throttles.py` | The rate limits of login, registration and invitation acceptance |
| `server/api/errors.py`, `server/api/error_codes.json` | The error codes of the API (`ErrorCode`), the handler that gives every error one shape, and the list of the codes that the client tests read, written by `make -C server error-codes`. See [api.md](api.md#errors) |
| `server/api/currencies.py` | The currencies a budget can be in (`CURRENCIES`). The client has the same list in `client/utils/currency.ts` |
| `server/api/mixins/` | Shared view code. Today: the refusal of an empty `PATCH` |
| `server/api/management/commands/` | `seed_demo` (demo data), `access_probe` (access check) and `export_error_codes` (writes `error_codes.json`). `debug_guard.py`, one folder up, makes the first two refuse to run when `DEBUG` is off |
| `server/api/migrations/` | Database migrations, generated by Django |
| `server/api/tests/` | Tests, one folder per subject (`authentication/`, `budget/`, `document/`, `flat_share/`, `invitation/`, `management/`, `profile/`, `todo/`), never per layer: the model, serializer and view tests of a subject sit together. The flat isolation test is `flat_share/test_flat_isolation.py`. `helpers.py` holds the factories every test uses (`make_user`, `make_flat`, `make_budget`, `make_todo`) |
| `server/api/admin.py` | The models shown in the admin site |
| `server/scripts/wait_for_db.py` | Used by `make dev` to probe and wait for the database |
| `server/pyproject.toml` | Ruff configuration |
| `server/requirements.txt`, `server/requirements-dev.txt` | Runtime packages, and development tools on top |
| `server/Dockerfile` | The `dev` and `production` images. See [deployment.md](deployment.md#dockerfiles) |

### Client: `client/`

The import alias `@/` points to `client/`.

| Path | Content |
|---|---|
| `client/package.json` | The client scripts (`scripts`) and packages |
| `client/app/` | Pages (Next.js App Router). One folder per URL, each with a `page.tsx` |
| `client/app/layout.tsx` | The layout around every page: texts provider, authentication provider, header and navigation (`AppShell`) |
| `client/app/components/ui/` | shadcn/ui components, added with `npx shadcn@latest add <name>` from `client/` (`client/components.json`). Biome ignores them; `.claude/rules/frontend.md` says what may be changed there |
| `client/app/components/` | The components used by several pages, in a folder per subject: `auth`, `budget`, `flat` (create, join, invite), `flatmates`, `home`, `layout`, `links`, `profile`, `settings` (the language and writing-style switches). `common` holds the small ones that know nothing about a flat (`Avatar`, `ErrorMessage`, `PageStatus`) |
| `client/app/<page>/components/` | Components used by one page only |
| `client/app/enums/` | The checklist categories |
| `client/app/lib/utils.ts` | `cn`, the class-name helper of the shadcn components |
| `client/api/services/` | The API calls, one file per resource (`authService.ts`, `budgetService.ts`, `checklistService.ts`, `documentService.ts`, `flatInviteService.ts`, `flatService.ts`, `taskService.ts`, `userService.ts`) |
| `client/api/request.ts` | `request(call, fallbackKey)`: what every service sends its calls through |
| `client/api/apiError.ts`, `client/api/handleError.ts` | From an API error code to the key of a message (`apiErrorKeys`), and from anything thrown to that key (`handleError`). See [i18n.md](i18n.md#errors) |
| `client/utils/api.ts` | The Axios clients: `apiClient` for `/api/v1/`, `apiFlatClient` for the routes of the user's flat |
| `client/utils/auth/` | The stored session (`session.ts`, the only module that touches `localStorage`), the `useAuth` hook, and `isAuth`, a wrapper that sends logged-out visitors to `/login` |
| `client/utils/apiWait.ts` | The wait for an API that starts: the delays, and whether a request has been waiting long enough to say so |
| `client/api/queries.ts` | Everything the app reads from the API, for `useQuery`, and `changeData` to change it after an action |
| `client/api/queryClient.ts` | The cache the pages share, and how long its data stays fresh |
| `client/utils/` (other files) | `currency.ts` (the currencies, `formatAmount`), `formatDate.ts`, `balance.ts` (who owes whom), `avatar.ts`, `registration.ts` (checks of the registration form) |
| `client/context/` | What every page shares: `AuthContext.tsx` (login, logout and the current user), `QueryProvider.tsx` (the cache), `ConfirmProvider.tsx` (the question before an action that cannot be undone) |
| `client/AGENTS.md` | Written by `next dev`, not by hand: tells coding agents to read the documentation of the installed Next.js |
| `client/i18n/` | Interface texts: `config.ts` (locales, writing styles), `messages/<locale>/<namespace>.json` (catalogs), `I18nProvider.tsx`, `errors.ts` (`AppError`), `preferences.ts` (cookies and the account). See [i18n.md](i18n.md) |
| `client/scripts/` | Node scripts: `i18n-check.mjs`, run by `npm run i18n:check` (catalogs against each other and against the code), and `colours-check.mjs`, run by `npm run colours:check` (see [theme.md](theme.md#the-check)) |
| `client/types/` | TypeScript types of the API resources |
| `client/public/images/` | Pictures served as they are |
| `client/__test__/` | Jest tests; `fixtures/` holds the builders of the objects they share (`aUser()`, `aFlat()`…), `helpers/` the rendering (`renderWithIntl`) and the mocks of the router and of the session |
| `client/Dockerfile` | The `dev` and `production` images. See [deployment.md](deployment.md#dockerfiles) |

Pages in `client/app/`:

| URL | Folder | Content |
|---|---|---|
| `/` | `app/page.tsx` | Home of the flat |
| `/login` | `app/login/` | Landing page |
| `/login/user` | `app/login/user/` | Login form |
| `/register` | `app/register/` | Registration form |
| `/profile` | `app/profile/` | The user's own profile |
| `/flatmate/<id>` | `app/flatmate/[id]/` | The profile of a flatmate |
| `/list`, `/list/<id>` | `app/list/` | Checklists and their tasks |
| `/expense` | `app/expense/` | Budget and expenses |
| `/agenda`, `/messages` | `app/agenda/`, `app/messages/` | Placeholders. See [roadmap.md](roadmap.md) |
| `/gobiloc` and below | `app/gobiloc/` | Static pages: about, contact, privacy, terms, conformity |

## Next

- [architecture.md](architecture.md): the data model, authentication, the isolation rule.
- [api.md](api.md): every route.
- [deployment.md](deployment.md): CI, environment variables, Docker.
