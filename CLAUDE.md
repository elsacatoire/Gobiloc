# Gobiloc

A web app for people who share a flat: checklists, a common budget, links to the flat's
documents, invitations. A Next.js 16 client (`client/`) talks to a Django 5 + DRF API
(`server/`, JWT with simplejwt) backed by PostgreSQL. Not deployed. `README.md` has the quick
start.

## The core rule

**Every route under `/flat/<id>/` checks that the user is a member of that flat, on writes
too.** A user belongs to one flat (`request.user.flat_share`); the flat id of the URL is never
trusted alone.

The check is the permission class `IsFlatMember` (`server/api/permissions.py`): every viewset
under `/flat/<id>/` declares `permission_classes = [IsAuthenticated, IsFlatMember]`, and takes
the flat and any parent (`todo_pk`, `budget_pk`) from the URL, never from the body. Do not
write the check in `get_queryset`: DRF does not call it on `create`, so it protects GET, PATCH
and DELETE and leaves POST open. Each route has a test for the "member of another flat" case
on every method. `make -C server probe` replays these probes on all the routes.

## Map

The detailed map, folder by folder, is in
[`docs/getting-started.md`](docs/getting-started.md#where-things-are): read it before looking
for a file, and update it there when something moves. In short:

- `server/`: Django project `gobiloc` (`settings.py`, `urls.py`) and its `api` app, one file
  per model, serializer and viewset; tests in `server/api/tests/`, one folder
  per subject.
- `client/`: pages and components in `app/`, API calls in `api/services/`, what the whole app
  shares in `context/`, types of the API in `types/`, interface texts in `i18n/`, Jest tests in
  `__test__/`. `client/AGENTS.md` is written by `next dev` (do not edit it): it says to read the
  Next.js docs of `node_modules/next/dist/docs/` before writing Next.js code.
- `e2e/`: end-to-end tests (Playwright): the scenarios (`make e2e`) and the screenshots of the
  main pages (`make e2e-visual`, `make e2e-update`).
- `docs/`: `docs/README.md` lists the pages (`api.md`, `architecture.md`, `i18n.md`, `theme.md`,
  `deployment.md`, `design/browser-storage.md`…).
- `.claude/`: rules (`rules/`), lessons (`rules/lessons/`), skills (`skills/`).

## Commands

- `make check`: every check CI runs, backend then client. Run it before saying a change is
  done. Parts: `make check-server`, `make check-client`.
- `make dev`: database, migrations, API on :8000, client on :3000. Needs `server/.env`
  (`cp server/.env.example server/.env`) with `DEBUG=True`: it is `False` by default, which
  turns on the HTTPS redirect.
- `make help` lists the root targets, `make -C server help` the backend targets;
  `client/package.json` holds the client scripts. The lists are not copied in the docs.
- The backend tests need the database of `server/.env`.

Use these scripts rather than ad-hoc commands; when a step is missing, add it as a target or a
script.

## Working rules

- Every change goes on a branch and through a pull request. No commit on `main`.
- Commits: Conventional Commits, in English, imperative (`fix(api): check flat membership on
  create`). One intent per commit.
- Work is tracked in GitHub issues; the pull request says `Closes #n`.
- English for code, comments, commits, issues and docs. The interface texts are in French and
  English, in the catalogs of `client/i18n/messages/` (never in a component: `docs/i18n.md`).
  A new text goes in both languages.
- Never commit `.env` files or secrets. Never print a secret value (in chat, in a log, in a
  test). A new variable goes in `.env.example` with an empty value.
- Details by area: `.claude/rules/backend.md`, `.claude/rules/frontend.md`,
  `.claude/rules/writing.md` (how to write an interface text), `.claude/rules/lexicon.md` (the
  word for each thing, in French and English).
- Explain each choice with the rule or the standard behind it, and say it before doing something
  that is not good practice: `.claude/rules/explaining.md`. The pull request has a "Why this way"
  part, and its Discord message a shorter one.
- When you learn something reusable, add it to `.claude/rules/lessons/<stack>.md`.

## Skills

- `/check`: run every check and sum up what breaks.
- `/dev-up`: start the database, the demo data, the API and the client.
- `/new-endpoint`: add a full API route, from the model to the client service.
- `/access-probe`: list the routes a non-member can read or change.
- `/review-writing`: check the interface texts against the writing rules.
