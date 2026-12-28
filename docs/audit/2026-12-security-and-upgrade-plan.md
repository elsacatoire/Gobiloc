# Gobiloc upgrade plan

> **Closed on 27/12/2026.** A dated record: 31 of the 33 tickets are done (issues #81 to #113,
> closed). Open: [#110](https://github.com/elsacatoire/Gobiloc/issues/110) (T30, Docker setup)
> and [#111](https://github.com/elsacatoire/Gobiloc/issues/111) (T31, production images and
> host). The checkboxes below were not ticked as the work went: the state of each ticket is
> the state of its issue. `AUDIT.md` and `PLAN.md` in the text are the former names of the
> audit and of this page.

Follow-up to the audit ([2026-12-security-and-upgrade.md](2026-12-security-and-upgrade.md), commit `0b7b61a`). The references `S1`, `C3`… point to its findings.

- **33 tickets, 7 phases.** One ticket = one PR, in order: each ticket assumes the previous ones are merged, unless marked "independent".
- **Titles in English**, ready to become GitHub issues; the rest was written in French for review, and is translated here.
- **Size**: S = less than an hour of review, M = half a day, L = more.
- **GitHub issues**: each ticket has its issue, written next to its id (T01 is #81, up to T33 = #113). The tracking issue is [#114](https://github.com/elsacatoire/Gobiloc/issues/114).

## Overview

| Phase | Goal | Tickets | State at the end |
|---|---|---|---|
| 0. Foundation | Same standards as the other projects | T01 to T07 (#81 to #87) | `main` green, a single CI, README, `docs/`, Claude folder |
| 1. Backend security | Close the vulnerabilities | T08 to T15 (#88 to #95) | Isolation holds on writes, sound configuration |
| 2. Usable client | Get out of "localhost + flat no. 1" | T16 to T21 (#96 to #101) | A new user can sign up, create a flat, use it |
| 3. Dependencies | Catch up two years | T22 to T24 (#102 to #104) | Zero critical or high alert |
| 4. Unfinished features | Finish or remove | T25 to T29 (#105 to #109) | No more dead button or empty page |
| 5. Docker and deployment | Start with one command | T30 to T31 (#110 to #111) | `docker compose up` works; production images |
| 6. Tests | Lock | T32 to T33 (#112 to #113) | Main journeys covered |

The foundation comes first so that all the following fixes are checked by CI and documented as they go. If the priority is to close the vulnerabilities before anything else, T08 and T09 can come right after T01.

## Phase 0 — Foundation: same standards as the other projects

### T01 ([#81](https://github.com/elsacatoire/Gobiloc/issues/81)) — Make `main` green: fix the failing test and the lint errors (S)
- **Why**: 1 red backend test out of 62, 51 Ruff errors, 20 Biome errors outside `client/app`. No reliable CI is possible before that.
- **Done when**:
  - [ ] `python manage.py test`: 62/62.
  - [ ] `ruff check` and `ruff format --check` pass on `server/`.
  - [ ] Biome passes on all of `client/` (except `components/ui`).
  - [ ] `@biomejs/biome` is a pinned development dependency in `client/package.json`.

### T02 ([#82](https://github.com/elsacatoire/Gobiloc/issues/82)) — Add project scripts for every check (S)
- **Why**: rule "project scripts rather than ad-hoc commands". Today there is no `typecheck` or `format` script, and no entry point on the server side.
- **Done when**:
  - [ ] `client/package.json`: `typecheck`, `lint`, `format`, `format:check`, `test`, `build`.
  - [ ] `server/`: a `Makefile` (`make install`, `lint`, `test`, `migrate`, `run`); Ruff configured in `pyproject.toml` in place of black and isort.
  - [ ] A root `Makefile`: `make check` runs everything, `make dev` starts the database, the server and the client.

### T03 ([#83](https://github.com/elsacatoire/Gobiloc/issues/83)) — Replace the four workflows with a single `✅ Checks` workflow (M)
- **Why**: align with `axel` and `akrocounter` (`ci.yml`, `pull_request` + `push` on `main`, `concurrency`, `permissions: contents: read`). The current workflows do not run Jest, publish a folder that does not exist, use Node 20 and an unpinned Biome.
- **Done when**:
  - [ ] `.github/workflows/ci.yml` with two jobs: `server` (Ruff, `makemigrations --check`, tests with a PostgreSQL service) and `client` (`npm ci`, typecheck, lint, Biome, Jest, build).
  - [ ] The jobs call the scripts of T02, not inline commands.
  - [ ] `biome.yml`, `ruff.yml`, `build_back.yml`, `build_front.yml` deleted; no GitHub secret is required for the tests.
  - [ ] CI runs and passes on the PR itself.
- **Note**: find out along the way why no run appears on GitHub today (Actions may be disabled on the repository: a setting on Elsa's side).

### T04 ([#84](https://github.com/elsacatoire/Gobiloc/issues/84)) — Clean up the repository root (S)
- **Done when**:
  - [ ] `.env.local` and the empty root `package-lock.json` are removed; `server/.dockerignore` filled in.
  - [ ] One `.env.example` per part (`server/`, `client/`, root for compose), empty values.
  - [ ] `.github/dependabot.yml`: grouped, weekly updates for `pip`, `npm` and `github-actions`.
  - [ ] `LICENSE` file added, or MIT mention removed from the README (Elsa's decision).
  - [ ] Unused images and components deleted (list in the audit).

### T05 ([#85](https://github.com/elsacatoire/Gobiloc/issues/85)) — Rewrite the README (S)
- **Why**: the current README describes `backend/` and `frontend/` folders that do not exist and a messaging feature that is absent.
- **Done when**:
  - [ ] At the top: what it is, how to run it locally, how it is deployed ("not deployed").
  - [ ] `Checks` badge, version badges (Next, Django, Python, Node).
  - [ ] "What works / what is planned" table, quick start in three commands, links to `docs/`.
  - [ ] `client/README.md`, `client/README-local.md`, `server/README.md`, `Docker-README.md` reduced to a pointer or deleted.

### T06 ([#86](https://github.com/elsacatoire/Gobiloc/issues/86)) — Add a `docs/` folder (M)
- **Done when**:
  - [ ] `docs/getting-started.md`: step-by-step installation, commands, where things are.
  - [ ] `docs/architecture.md`: data model (from `DiagrammeBDD.drawio`), JWT authentication, per-flat isolation rule.
  - [ ] `docs/api.md`: `server/API_DOC.md` moved and corrected (token lifetimes, real routes).
  - [ ] `docs/deployment.md`: CI, environment variables, Docker, "not deployed" state.
  - [ ] `docs/roadmap.md`: planned features (agenda, messages, documents, version for owners).
  - [ ] `AUDIT.md` and `PLAN.md` stored under `docs/audit/`, or left out of the repository (see questions).

### T07 ([#87](https://github.com/elsacatoire/Gobiloc/issues/87)) — Add the Claude Code setup: `CLAUDE.md`, rules, settings and first skills (M)
- **Done when**:
  - [ ] `CLAUDE.md`: map of the repository, check commands (`make check`), working rules (branch + PR, conventional commits, never a `.env`), and the central business rule: *every route under `/flat/<id>/` checks membership, on writes too*.
  - [ ] `.claude/rules/`: `backend.md` (view, serializer, permission, one test per route), `frontend.md` (a single API client, no hard-coded URL, errors displayed), `lessons/`.
  - [ ] `.claude/settings.json`: read and check commands pre-authorized (`make check`, `npm test`, `manage.py test`, read-only `git`/`gh`).
  - [ ] `.claude/launch.json`: development servers `server` (8000) and `client` (3000).
  - [ ] `.gitignore`: `.claude/worktrees/`, `.claude/settings.local.json`.
  - [ ] Four first skills:

| Skill | Role |
|---|---|
| `/check` | Runs all the checks (lint, types, tests, build, migrations) and sums up what breaks, before a PR |
| `/dev-up` | Starts the database, applies the migrations, creates a demo data set (2 flats, 3 accounts) and starts the server and the client |
| `/new-endpoint` | Adds a complete API route: model, serializer, view with the flat permission, tests including the "member of another flat" case, entry in `docs/api.md`, service on the client side |
| `/access-probe` | Replays the authorization probes of the audit on every route and lists those a non-member can read or modify |

## Phase 1 — Backend security

### T08 ([#88](https://github.com/elsacatoire/Gobiloc/issues/88)) — Enforce flat membership on every write (M) — S1
- **What**: a DRF permission class `IsFlatMember` applied to all the views nested under `/flat/<id>/`, for every action.
- **Done when**:
  - [ ] A non-member receives 403 on the `POST` of a list, task, budget and expense (the 5 cases of the S1 table).
  - [ ] `todo`, `budget` and `flat_share` are no longer read from the body: they come from the URL.
  - [ ] The duplicated checks in the four `get_queryset` are replaced by the permission.
  - [ ] One test per route for the "member of another flat" case.

### T09 ([#89](https://github.com/elsacatoire/Gobiloc/issues/89)) — Read `DEBUG`, allowed hosts and CORS origins from the environment (S) — S2, S8
- **Done when**:
  - [ ] `DEBUG=False` does give `settings.DEBUG is False` (test).
  - [ ] `ALLOWED_HOSTS` and `CORS_ALLOWED_ORIGINS` come from variables, with local default values.
  - [ ] Outside `DEBUG`: HTTPS redirect, secure cookies, HSTS; `manage.py check --deploy` without a warning.

### T10 ([#90](https://github.com/elsacatoire/Gobiloc/issues/90)) — Lock expense payer and amount, and keep tasks in their list (S) — S4, S5
- **Done when**:
  - [ ] The payer of an expense must be a member of the flat; by default, the logged-in user.
  - [ ] Strictly positive amount.
  - [ ] The `todo` field of a task can no longer be changed.

### T11 ([#91](https://github.com/elsacatoire/Gobiloc/issues/91)) — Fix user updates: password change, email normalisation (M) — S3, S11
- **Done when**:
  - [ ] `PATCH /user/<id>/` no longer accepts `password`.
  - [ ] Dedicated route to change the password: old password required, validation, hashing.
  - [ ] E-mail lowercased on registration, on login and on update.

### T12 ([#92](https://github.com/elsacatoire/Gobiloc/issues/92)) — Throttle login, registration and invitation endpoints (S) — S6
- **Done when**: beyond a threshold per IP and per account, the response is 429 (test).

### T13 ([#93](https://github.com/elsacatoire/Gobiloc/issues/93)) — Shorten token lifetimes and add a server-side logout (S) — S7
- **Done when**:
  - [ ] Access token of 15 min, refresh of 30 days (values to confirm).
  - [ ] `POST /token/logout/` blacklists the refresh token; the client calls it.

### T14 ([#94](https://github.com/elsacatoire/Gobiloc/issues/94)) — Make invitations single-purpose and safe (S) — S10
- **Done when**: the response no longer exposes the e-mail of the inviter; the flat id of the URL is checked; expired codes are deleted; the code is generated by `secrets`.

### T15 ([#95](https://github.com/elsacatoire/Gobiloc/issues/95)) — Compute balances per flat (S) — S9
- **Done when**: `users_with_expenses` only counts the expenses of the budgets of the flat, returns numbers, in a single SQL query.

## Phase 2 — Usable client

### T16 ([#96](https://github.com/elsacatoire/Gobiloc/issues/96)) — Use one API client configured by `NEXT_PUBLIC_API_URL` (M) — C2, C3, C10
- **Done when**:
  - [ ] No `localhost:8000` left in `client/`.
  - [ ] `utils/api.ts` and `utils/apiFlat.ts` merged; the flat id is read on each request.
  - [ ] Expired token and refused refresh: clean return to `/login`, tokens erased; a single refresh for several simultaneous 401s.
  - [ ] Backend stopped: an error message, no exception.

### T17 ([#97](https://github.com/elsacatoire/Gobiloc/issues/97)) — Show API errors instead of freezing on "Chargement…" (S) — C1
- **Done when**: `handleError` exported and imported; `setLoading(false)` in a `finally`; each page displays an error message in French; a lint rule forbids undefined identifiers.

### T18 ([#98](https://github.com/elsacatoire/Gobiloc/issues/98)) — Keep the session after a page reload and guard every page (M) — C4, C8
- **Done when**: F5 on a protected page does not log out; `/list` and `/list/[id]` are protected; `app/_middleware.ts` deleted.

### T19 ([#99](https://github.com/elsacatoire/Gobiloc/issues/99)) — Fix the balance table (S) — C5 · depends on T15
- **Done when**: total, average and balance correct with two payers or more; Jest test.

### T20 ([#100](https://github.com/elsacatoire/Gobiloc/issues/100)) — Create a default budget with each flat (S) — C6
- **Done when**: creating a flat creates its budget; migration for the existing flats; the budget page displays an empty state instead of blocking.

### T21 ([#101](https://github.com/elsacatoire/Gobiloc/issues/101)) — Let a new user create a flat from the home page (M) — C7 · depends on T16, T20
- **Done when**: an account without a flat sees "Créer une colocation" (create a flat) and "Rejoindre avec un code" (join with a code); after either one, everything works without a reload.

## Phase 3 — Dependencies

### T22 ([#102](https://github.com/elsacatoire/Gobiloc/issues/102)) — Upgrade backend dependencies (M)
- **Done when**: Django 5.2 LTS, DRF, simplejwt and PyJWT up to date; `drf-yasg`, `pip`, `wheel`, `setuptools` removed from `requirements.txt`; development dependencies separated; `pip-audit` without a high alert; Dependabot PR no. 75 closed.

### T23 ([#103](https://github.com/elsacatoire/Gobiloc/issues/103)) — Upgrade Next.js to the latest 14.2.x and patch client dependencies (S)
- **Done when**: `next` and `eslint-config-next` on the same 14.2.x; `axios`, `postcss`, `zod` up to date; `npm audit --omit=dev` without a critical alert; Dependabot PRs no. 72 to 79 closed.

### T24 ([#104](https://github.com/elsacatoire/Gobiloc/issues/104)) — Move to the current Next.js major (L) — independent, can wait
- **Done when**: latest major version of Next and of React, build and tests green; PR no. 80 closed.

## Phase 4 — Unfinished features

### T25 ([#105](https://github.com/elsacatoire/Gobiloc/issues/105)) — Leave a flat and delete an account for real (M) — S12
- **Done when**: "Partir de la coloc" (leave the flat) and "Supprimer mon compte" (delete my account) work, with a confirmation; a flat without a member is deleted; the privacy page tells the truth.

### T26 ([#106](https://github.com/elsacatoire/Gobiloc/issues/106)) — Invite flatmates from the profile page and make profile editing work (M)
- **Done when**: "Inviter à rejoindre" (invite to join) generates and displays a code; name and avatar saved on the server side; no more hard-coded values (`Rue Malbec`).

### T27 ([#107](https://github.com/elsacatoire/Gobiloc/issues/107)) — Fix the registration and login forms (S)
- **Done when**: special characters accepted and rules displayed; distinct 409 error; correct links to the terms; automatic login after registration; "Effacer" (clear) empties the form; login failure displayed in the page.

### T28 ([#108](https://github.com/elsacatoire/Gobiloc/issues/108)) — Remove or hide unfinished screens (S)
- **Done when**: `agenda` and `messages` taken out of the menu; "Perso / Toustes" toggle removed; "Supprimer la sélection" (delete the selection) takes the already checked tasks into account; list deletion with a confirmation; `console.log` removed.

### T29 ([#109](https://github.com/elsacatoire/Gobiloc/issues/109)) — Fix navigation and accessibility basics (S)
- **Done when**: a menu visible at every width; labels linked to their fields; icon buttons named; page titles; interface texts all in French.

## Phase 5 — Docker and deployment

### T30 ([#110](https://github.com/elsacatoire/Gobiloc/issues/110)) — Make `docker compose up` start the whole app for development (M)
- **Done when**: database, server (migrations applied) and client start from a fresh clone with a `.env` copied from the example; pgAdmin optional (profile); the duplicate `compose.yaml` files are deleted; a CI job builds the images.

### T31 ([#111](https://github.com/elsacatoire/Gobiloc/issues/111)) — Add production images and choose a host (L)
- **Done when**: server under Gunicorn, client with `next start` (`standalone` output), pinned images, non-root user; `docs/deployment.md` describes the chosen hosting.
- **Note**: the OVH shared hosting runs neither Django nor Node; a VPS or a managed service is needed. To be decided before starting.

## Phase 6 — Tests

### T32 ([#112](https://github.com/elsacatoire/Gobiloc/issues/112)) — Cover the client's core logic with unit tests (M)
- **Done when**: Jest tests for authentication (login, refresh, logout), the expense form, the balances, the registration forms; coverage measured on all of `client/`, not only the imported files.

### T33 ([#113](https://github.com/elsacatoire/Gobiloc/issues/113)) — Add an end-to-end smoke test (M) — depends on T30
- **Done when**: a Playwright test plays "registration, creation of a flat, list, task, expense, invitation of a second account" against the Docker stack, run in CI.

## Questions to settle before starting

1. **Language of the repository.** The current README and docs are in French, your other projects in English. The plan assumes English for the code, the commits, the issues and the docs, with an interface in French.
2. **Security tickets on a public repository.** T08 to T14 describe exploitable vulnerabilities. As long as nothing is deployed, publishing them carries no real risk; otherwise, route them through a private GitHub security advisory.
3. **Where to store `AUDIT.md` and `PLAN.md`**: in `docs/audit/` of the repository, or out of the repository.
4. **Licence**: MIT as announced, or another one.
5. **Final goal**: simple repair of a learning project (stopping after phase 2 is possible), or going live (phases 3 and 5 mandatory).
