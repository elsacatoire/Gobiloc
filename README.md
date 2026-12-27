# Gobiloc

[![Checks](https://github.com/elsacatoire/Gobiloc/actions/workflows/ci.yml/badge.svg)](https://github.com/elsacatoire/Gobiloc/actions/workflows/ci.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![Django 5.2](https://img.shields.io/badge/Django-5.2-092E20?logo=django)
![Python 3.11](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![Node 24](https://img.shields.io/badge/Node-24-5FA04E?logo=nodedotjs&logoColor=white)

**What it is.** A web app for people who share a flat: shared checklists, a common budget with
who-owes-whom, and invitations to join a flat. A Next.js client (`client/`) talks to a Django
REST API (`server/`) backed by PostgreSQL.

**Run it locally.** Three commands, detailed in [Quick start](#quick-start):
`cp server/.env.example server/.env`, `make install`, `make dev`. Or, with Docker only:
`docker compose up --build` ([details](docs/deployment.md#docker)).

**Deployment.** Not deployed. There is no hosted instance and no deployment pipeline yet.

Gobiloc started as a learning project by the Gobisoft team (see [Team](#team)).

## What works, what is planned

| Feature | State |
|---|---|
| Sign up, log in (JWT) | Works |
| Flat: create, invite, join with a code, leave, list of flatmates | Works |
| Checklists and tasks | Works |
| Budget: expenses and balance between flatmates | Works |
| Budget in the currency the flat chooses | Works |
| Profile: username, avatar, gender, pronouns, diet, allergens, status; change them, delete the account | Works |
| A flatmate's profile, in a popover and on a page | Works |
| Interface in French or English, inclusive writing as an option in French | Works |
| Agenda | Planned: placeholder page |
| Messages between flatmates | Planned: placeholder page |
| Shared documents | Planned |
| Version for owners (rent, contracts, reminders) | Planned |

This is the one feature table; the [roadmap](docs/roadmap.md) details what is planned. The app
is not deployed: [what is left before going live](docs/deployment.md#before-going-live). Work
is tracked in the [tracking issue #114](https://github.com/elsacatoire/Gobiloc/issues/114).

## Quick start

You need Python 3.11 or 3.12, Node 24, `make`, and PostgreSQL (a local one, or Docker to start
the one of `compose.yaml`).

```bash
cp server/.env.example server/.env   # then fill in the secret key and the database
make install                         # backend virtual environment and client packages
make dev                             # database, migrations, API on :8000, client on :3000
```

Then open <http://localhost:3000>.

`make dev` uses the database described in `server/.env`. When nothing listens on its host and
port, it starts the `db` service of `compose.yaml` with the same user and password.

## Commands

| Command | What it does |
|---|---|
| `make check` | Every check CI runs: Ruff, migrations check, backend tests, type check, ESLint, Biome, i18n check, Jest, client build |
| `make dev` | Database, migrations, then API and client together |
| `make -C server test` | Backend tests only (`make -C server help` lists the backend targets) |
| `npm --prefix client run check` | Client checks only (`typecheck`, `lint`, `format:check`, `test`, `build`) |
| `make -C server format` / `npm --prefix client run format` | Apply the formatters |
| `DEMO_PASSWORD=… make -C server seed` | Demo data for local development: 2 flats, 3 accounts (`alice@`, `bob@`, `carol@demo.gobiloc.test`) |
| `make -C server audit` | `pip-audit` on the backend requirements |
| `make -C server probe` | Access check: lists the `/flat/<id>/` routes a non-member can use. Writes nothing (rolled back); not part of `make check` |

Ruff also runs as a pre-commit hook:
`server/.venv/bin/pre-commit install --config server/.pre-commit-config.yaml`.

## Documentation

The details are in [`docs/`](docs/README.md):

- [Getting started](docs/getting-started.md): step-by-step setup, every command, where things are.
- [Architecture](docs/architecture.md): data model, JWT authentication, per-flat isolation rule.
- [API reference](docs/api.md): every route, with its fields and errors.
- [Deployment](docs/deployment.md): CI, environment variables, Docker, what is missing before going live.
- [Roadmap](docs/roadmap.md): planned features.
- [First audit](docs/audit/2026-12-security-and-upgrade.md) (December 2026, security and upgrade) and its
  [plan](docs/audit/2026-12-security-and-upgrade-plan.md): a closed record of an older commit.

## Layout

| Path | Content |
|---|---|
| `client/` | Next.js 16 app (App Router, TypeScript, Tailwind, shadcn/ui). Pages in `client/app/`, API calls in `client/api/` |
| `server/` | Django 5 project `gobiloc` and its `api` app (models, serializers, views, tests) |
| `docs/` | The documentation: setup, architecture, API routes, deployment, roadmap, audit |
| `compose.yaml`, `docker/` | Docker services (database, pgAdmin, API, client) |
| `.github/workflows/ci.yml` | The checks run on each pull request |

## Team

- **Elsa Catoire**: [GitHub](https://github.com/elsacatoire), [LinkedIn](https://www.linkedin.com/in/elsa-catoire-11402753/)
- **Kévin Cheron**: [GitHub](https://github.com/TheUtopy), [LinkedIn](https://www.linkedin.com/in/kevin-cheron/)
- **Florian Lusson**: [GitHub](https://github.com/FlorianLUSSON), [LinkedIn](https://www.linkedin.com/in/florianlusson/)

## Licence

No licence has been chosen yet.
