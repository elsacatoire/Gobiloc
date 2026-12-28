# Audit, December 2026

> **Closed on 27/12/2026.** A dated record, kept to explain why the code is as it is (the
> permission class, the error handler). It describes `main` at commit `0b7b61a`: file names,
> line numbers and counts below are those of that commit, not of the current code. The
> follow-up work is in the [plan](2026-12-security-and-upgrade-plan.md): 31 of its 33 tickets
> are done. Open: [#110](https://github.com/elsacatoire/Gobiloc/issues/110) (Docker setup) and
> [#111](https://github.com/elsacatoire/Gobiloc/issues/111) (production images and host).

- **Repository**: `elsacatoire/Gobiloc`, branch `main` at commit `0b7b61a` (last commit on 16/01/2025, last human activity in January 2025).
- **Audit date**: 23/12/2026.
- **Scope**: the whole repository. Django REST backend (`server/`), Next.js 14 client (`client/`), Docker, CI, dependencies, documentation.
- **Method**: full read of the code except the generated shadcn components, then execution: backend tests on a local PostgreSQL 15, 14 authorization probes written for the audit, `ruff`, `pip-audit`, `manage.py check --deploy`, and on the client side `tsc`, `next lint`, Biome, Jest, `next build`, `npm audit`.
- **Not done**: no walk-through in a browser against a running backend, no `docker build` (Docker was not started on the machine).

Each finding carries a level of proof: **verified** (reproduced by a test or a tool) or **read** (deduced from the code, not executed).

## In short

The project is a well-structured training prototype (models, serializers and views kept apart, 62 backend tests, CI in place), stopped for almost two years. It cannot be deployed as it is, for three reasons:

1. **The isolation between flats does not hold on writes.** Any logged-in account can create lists, tasks, budgets and expenses in someone else's flat (verified).
2. **The client only works on a development machine with flat no. 1.** The API URLs are hard-coded to `localhost:8000`, the flat id is frozen at load time, and any API error blocks the page on "Chargement…".
3. **The dependencies are two years behind**, including critical vulnerabilities in `next` and `PyJWT`, and the client Docker image cannot be built.

Reads are correctly protected: a user cannot read the data of another flat (verified).

## 1. Backend security

### Critical

**S1. Creating data in someone else's flat** (verified)

The membership checks are in `get_queryset`, which DRF does not call on a `POST`. Creations are therefore never checked. With an account "bob" that is a member of flat B:

| Request from bob | Response | Effect |
|---|---|---|
| `POST /flat/A/todo/` | 201 | list created in flat A |
| `POST /flat/A/todo/<todo A>/task/` | 201 | task added to A's list |
| `POST /flat/B/todo/<todo B>/task/` with `todo=<todo A>` in the body | 201 | same, through his own path |
| `POST /flat/A/budget/` | 201 | budget created in A |
| `POST /flat/A/budget/<budget A>/expense/` with `user=alice` | 201 | expense of 9,999 € charged to alice |

- Where: `server/api/views/todo_view.py:31-34`, `budget_view.py:30-33`, `task_view.py:12-42`, `expense_view.py:11-41`.
- Fix: one shared DRF permission "member of the flat in the URL", applied to every action, and serializers that no longer take `todo`, `budget` or `flat_share` from the body.

**S2. `DEBUG` is always on** (verified)

`server/gobiloc/settings.py:28` reads `DEBUG = config("DEBUG")` without a cast. The value is a string: with `DEBUG=False` in the environment, `settings.DEBUG` is `'False'`, which is truthy. In production, the detailed error pages (code, variables, configuration) would be public. Fix: `config("DEBUG", cast=bool, default=False)`.

**S3. Changing one's password through the API breaks the account** (verified)

`UserViewSet` is a full `ModelViewSet` (`user_view.py:17`) and `UserSerializer` only overrides `create`. A `PATCH /user/<id>/` with `password` writes the password **in clear text** to the database, without validation. After that, neither the old nor the new password can log in. The client does not call this route today, but it is open.

### High

**S4. The payer and the amount of an expense are free** (verified). A member can charge an expense to any user, including one from another flat, and enter a negative amount (`-500.00` is accepted). Where: `server/api/serializers/expense_serializer.py:11`.

**S5. A task can be moved to the list of another flat** (verified). A `PATCH` on a task with `todo=<list of another flat>` returns 200. Where: `task_serializer.py:12`.

**S6. No limit on attempts** (verified). 30 failed logins in a row all return 401, with no lockout. Neither login, nor registration, nor invitation acceptance is limited (`settings.py:146-153`).

**S7. Long-lived tokens that cannot be revoked** (read). Access token of 20 h, refresh token of 90 days (`settings.py:156-158`). There is no logout route: the blacklist is installed but nothing feeds it on logout. The doc says 5 minutes (`server/API_DOC.md:76`).

**S8. Configuration not made for a deployment** (verified with `check --deploy`, 7 warnings). `ALLOWED_HOSTS = []`, CORS origin hard-coded to `http://localhost:3000`, no forced HTTPS and no secure cookies, no `STATIC_ROOT`. The server `Dockerfile` starts `runserver`, the development server (`server/Dockerfile:10`).

### Medium

- **S9. Balance computed across all flats** (verified). `users_with_expenses` adds up all the expenses of the user, including those of a former flat (`user_expense_serializer.py:15`).
- **S10. Reusable invitations** (verified). A code stays valid for 7 days for an unlimited number of people and is never deleted. The response exposes the e-mail address of the inviter. `POST /flat/<B>/create-invite/` ignores the id in the URL.
- **S11. Login is sensitive to the case of the e-mail** (verified). Registration lowercases the e-mail, login does not: registering with `Carol@X.fr` and then logging in with the same input returns 401. A `PATCH` of the e-mail does not normalise it either.
- **S12. Deleting one's account leaves an orphan flat** (verified). `DELETE /user/<id>/` works, but the empty flat stays in the database. There is no route to leave a flat.
- **S13. A `.env` file was committed** in the history (commit `2cb4f31`, July 2024), with a `SECRET_KEY` and a database password. They look like development values, but the repository is public: never reuse them.

## 2. The Next.js client

### Critical

**C1. Any API error blocks the page** (verified in the build). `client/api/handleError.ts` has no `export` and is imported nowhere, while 11 places call `handleError(...)`. TypeScript does not see it, but at runtime the function does not exist: the `catch` throws a `ReferenceError` and the home, profile, budget and list pages stay on "Chargement…".

**C2. Hard-coded API URL** (verified). `http://localhost:8000` appears in 5 files (`utils/api.ts:5`, `utils/apiFlat.ts:11`, `context/AuthContext.tsx:105`, `RegisterCard.tsx:75`, `api/services/userService.ts:7`). No environment variable is read.

**C3. Flat id frozen at load time** (read). `client/utils/apiFlat.ts:7-12` computes the URL only once, before login, with flat `1` as the default. A user of flat 2 who logs in on a fresh browser calls `/flat/1/…`, receives 403, then falls into C1. After joining a flat, the URL stays `/flat/null/` until the page is reloaded.

### High

- **C4. The session does not survive a reload** (read). The restore from `localStorage` is commented out (`AuthContext.tsx:34-83`): each F5 sends the user back to `/login`.
- **C5. Balance table wrong as soon as there are two payers** (read). The server returns the totals as strings, the client adds them with `+` (`FlatmatesBalance.tsx:26-32`): `"50.00"` and `"30.00"` give `"050.0030.00"` and an average of `NaN`.
- **C6. Budget page blocked when there is no budget** (read). The client reads `data[0]` (`budgetService.ts:8`), and nothing creates a budget outside the Django admin.
- **C7. No way to create a flat from the interface** (verified). There is no `POST /flat/` call in the client: one can only join with a code.
- **C8. Route protection** (verified in the build). `client/app/_middleware.ts` is never executed: Next expects `middleware.ts` at the root. The `/list` pages are not protected on the client side. No data leaks, because the API requires the token.
- **C9. Tokens in `localStorage`** (read). Combined with S7, an XSS vulnerability would give 90 days of access. No `dangerouslySetInnerHTML` in the code, no security headers.
- **C10. Refresh failure badly handled** (read). `unAuthenticatedURL()` calls the `useRouter` hook outside a component (`utils/auth/authUtils.ts:26-29`) and therefore cannot redirect. With the backend stopped, the interceptor throws a `TypeError`.

### Medium (unfinished features)

- "Supprimer mon compte" (delete my account) only logs the user out (`profile/page.tsx:126-133`), while the privacy page promises a right to erasure.
- Buttons with no action: "Inviter à rejoindre" (invite to join), "Partir de la coloc" (leave the flat). Profile editing only does a `console.log`.
- Registration: the password refuses any special character (`RegisterCard.tsx:53`), every error displays "Identifiants incorrects", the links to the terms point to 404 pages.
- The "Effacer" (clear) buttons submit the form instead of emptying it.
- `agenda` and `messages` pages are empty but present in the menu. The "Perso / Toustes" toggle has no effect.
- No navigation menu between 640 and 767 px wide.
- Accessibility: labels not linked to their fields, icon buttons without a name, which contradicts the RGAA conformity statement of the site.

## 3. Dependencies

| Package | Version | Finding |
|---|---|---|
| `next` | 14.2.21 | 35 security advisories, 4 of them critical (middleware authorization bypass, remote code execution through the image optimizer, which the application uses) |
| `axios` | 1.7.4 | 33 advisories, high level |
| `Django` | 5.0.11 | 23 advisories; the 5.0 branch is no longer maintained |
| `PyJWT` | 2.9.0 | 22 advisories, 1 of them critical |
| `djangorestframework` | 3.15.2 | 5 advisories |
| `sqlparse` | 0.5.0 | 11 advisories |

- `npm audit`: 35 vulnerabilities (3 critical, 22 high), 17 of them in production.
- GitHub shows at least 100 open Dependabot alerts and 7 Dependabot PRs waiting since 2025 (no. 72 to 80).
- `server/requirements.txt` also pins `pip`, `wheel` and `setuptools`, and installs `drf-yasg` without using it.

## 4. Tests, quality, CI

- **Backend**: 62 tests, **61 pass, 1 fails** with the pinned versions (`test_get_todos_of_a_non_existing_flat` expects the message `"Not found."`, DRF 3.15.2 returns another one). No test covers cross-flat writes, tasks or expenses.
- **Client**: only 1 test (`ExpenseList`). `tsc`, `next lint` and `next build` pass. Jest is not run in CI.
- **Ruff**: 51 errors (29 `RUF012`, 21 unsorted imports), 28 files to reformat.
- **Biome**: `./client/app` is clean, but CI only checks that folder; the others count 20 format errors. The Biome version is not pinned and the current version rejects the configuration of the repository.
- **CI**: `build_front.yml` uses Node 20 (end of life), `npm install` instead of `npm ci`, and publishes a `client/build` folder that does not exist. No run is visible on GitHub today, including on the open Dependabot PRs; I did not find out why.
- **Migrations**: up to date (`makemigrations --check` detects nothing).

## 5. Docker and documentation

- **The client image cannot be built** (read): `client/Dockerfile:48` copies `.nginx/nginx.conf`, which is not in the repository. Even with that file, serving `.next/static` with nginx does not run a Next application.
- **The `backend` service of `compose.yaml` cannot start** (read): no environment variable is passed to it, while `settings.py` requires `SECRET_KEY` and the database settings.
- PostgreSQL and pgAdmin are exposed on the host (ports 5432 and 5050).
- The root `README.md` describes `backend/` and `frontend/` folders that are called `server/` and `client/`, and announces a messaging feature that does not exist. `Docker-README.md` announces the client on port 3000, `compose.yaml` exposes it on 80.
- The server README mentions an MIT licence, but there is no `LICENSE` file.
- `.env.local` is committed at the root despite the `.gitignore` (a single key, `APP_ENV`, no secret). The root `package-lock.json` is empty.

## 6. Proposed order of fixes

1. **Write authorizations** (S1, S4, S5) with the tests that lock them. This is the only point that exposes user data.
2. **Configuration**: `DEBUG` (S2), `ALLOWED_HOSTS` and CORS through environment variables, API URL through `NEXT_PUBLIC_API_URL` (C2).
3. **Client usable outside flat 1**: `handleError` (C1), flat id read on each request (C3), session restored on reload (C4), sum of the balances (C5).
4. **Dependencies**: `next` to the latest 14.2.x first (no major change), `axios`, `Django` 5.2 LTS, `PyJWT`, then sorting of the Dependabot PRs.
5. **User account**: update serializer without the password, dedicated route to change the password (S3), real account deletion, leaving a flat, creating a flat (C7).
6. **CI and Docker**: repair the red test, run Jest, pin Biome, then redo the client image.
7. **Hardening**: limit on attempts (S6), token lifetimes and server-side logout (S7), single-use invitations (S10).

## What was not verified

- The real behaviour in a browser: C3, C4, C5, C6 and C10 come from reading the code.
- The build of the Docker images.
- The real exploitability of the `next` vulnerabilities in this setup: they are reported from the version ranges of `npm audit`.
- The reason why there are no CI runs on GitHub.
- Whether the application is or was deployed somewhere: nothing in the repository says so.
