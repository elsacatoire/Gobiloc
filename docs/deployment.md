# Deployment

## Current state

**Gobiloc is not deployed.** There is no hosted instance, no deployment pipeline, and no
hosting has been chosen. The application runs on a developer's machine only
(see [getting-started.md](getting-started.md)).

It is also not ready to be deployed. The reasons are in [Before going live](#before-going-live).

This page describes what exists today: the [CI](#ci), the
[environment variables](#environment-variables) and the [Docker files](#docker).

## CI

One workflow: `.github/workflows/ci.yml`, named "Checks".

- **When it runs**: on every pull request, and on every push to `main`.
- **Concurrency**: a new run on the same branch cancels the one in progress.
- **Permissions**: read-only access to the repository contents.
- **Secrets**: none. The values it uses are for a throwaway database, so the checks also run
  on pull requests from forks and from Dependabot.

It has two jobs, which call the same scripts as `make check`:

| Job | Runs on | Steps |
|---|---|---|
| `server` | Ubuntu, Python 3.11, with a `postgres:16` service container | `make install`, `make lint`, `make migrations-check`, `make test`, in `server/` |
| `client` | Ubuntu, Node 24 | `npm ci`, then `npm run typecheck`, `lint`, `format:check`, `test`, `build`, in `client/` |

The workflow checks the code. It builds no Docker image and deploys nothing.

`.github/dependabot.yml` asks Dependabot for weekly updates of the `pip` packages of
`server/`, the `npm` packages of `client/` and the GitHub Actions. Minor and patch versions
are grouped in one pull request per ecosystem.

## Environment variables

Three example files exist. Copy one to its real name and fill it in. The real files are
ignored by git and must never be committed.

### `server/.env.example` → `server/.env`

Read by `server/gobiloc/settings.py` through `python-decouple`. All seven are required:
Django does not start when one is missing.

| Variable | Use |
|---|---|
| `SECRET_KEY` | Django secret key. It also signs the JWT tokens |
| `DEBUG` | Debug mode. See the warning in [Before going live](#before-going-live) |
| `DB_NAME` | PostgreSQL database name |
| `DB_USER` | PostgreSQL user |
| `DB_PASSWORD` | PostgreSQL password |
| `DB_HOST` | PostgreSQL host |
| `DB_PORT` | PostgreSQL port |

These settings are not read from the environment today. They are written in `settings.py`:

| Setting | Value in the code |
|---|---|
| `ALLOWED_HOSTS` | `[]` |
| `CORS_ALLOWED_ORIGINS` | `["http://localhost:3000"]` |
| Token lifetimes (`SIMPLE_JWT`) | 20 hours for access, 90 days for refresh |

### `.env.example` (root) → `.env`

Read by `compose.yaml` only. `make dev` does not need it: it passes the database user and
password of `server/.env` to Docker.

| Variable | Use |
|---|---|
| `POSTGRES_USER` | User of the PostgreSQL container |
| `POSTGRES_PW` | Password of that user |
| `PGADMIN_MAIL` | Login of the pgAdmin container |
| `PGADMIN_PW` | Password of pgAdmin |

### `client/.env.example` → `client/.env.local`

It holds no variable. The client reads no environment variable yet: the API address
`http://localhost:8000` is written in the code, in `client/utils/api.ts`,
`client/utils/apiFlat.ts`, `client/context/AuthContext.tsx`,
`client/api/services/userService.ts` and the registration form.

## Docker

Docker is used for one thing today: `make dev` starts the `db` service when no database
answers on the host and port of `server/.env`. The other services are described below as
they are in the files. The images were not built to write this page.

### `compose.yaml` (root)

| Service | Image or build | Port on the host | Notes |
|---|---|---|---|
| `db` | `postgres:16.2` | 5432 | Database `gobiloc`. Data kept in the volume `postgres_data`. User and password from `POSTGRES_USER` and `POSTGRES_PW` |
| `pgadmin` | `dpage/pgadmin4:latest` | 5050 | Login from `PGADMIN_MAIL` and `PGADMIN_PW` |
| `backend` | Built from `server/Dockerfile`, stage `builder` | 8000 | Starts `manage.py runserver 0.0.0.0:8000` |
| `frontend` | Built from `client/Dockerfile`, last stage | 80 | nginx |

### Dockerfiles

- **`server/Dockerfile`**: `python:3.11-alpine`, installs `requirements.txt`, copies the code
  and starts Django's development server. A second stage, `dev-envs`, adds git and Docker
  tools.
- **`client/Dockerfile`**: four stages. `development` (`node:lts`, `npm ci`, `npm start`),
  `build` (`npm run build`), `dev-envs` (git and Docker tools), and `production`
  (`nginx:alpine` with files copied from the build).
- **`docker/postgres/Dockerfile`**: `postgres:16.2` with the database name `gobiloc`.
- **`server/.dockerignore`** keeps `.env` files, the virtual environment and caches out of the
  backend image.

Other files: `server/compose.yaml`, `client/compose.yaml` and `docker/postgres/compose.yaml`
each repeat one part of the root file. `docker/postgres/postgres-README.md` explains how to
connect pgAdmin to the database.

### Known problems

Confirmed by reading the files:

- **The `frontend` image cannot be built.** The `production` stage of `client/Dockerfile`
  copies `.nginx/nginx.conf`, and there is no `.nginx` folder in `client/`. The stage also
  copies only `.next/static` and `.next/server` into nginx, which does not run a Next.js
  server.
- **The `backend` service receives no environment variable**, and `server/.dockerignore`
  keeps `.env` out of the image. The settings require `SECRET_KEY` and the database
  variables, so Django cannot start in that container as it is.
- **The `backend` image runs `runserver`**, Django's development server. It is not made for
  production.
- **`db` and `pgadmin` both declare an image and a build context** (`docker/postgres`). For
  `pgadmin`, that build context is the PostgreSQL Dockerfile.
- **`docker/postgres/Dockerfile` sets a user and a password in lower-case variable names**,
  which the official PostgreSQL image does not read. The compose file sets the real ones.
- **Images are not pinned**: `node:lts`, `dpage/pgadmin4:latest`, `nginx:alpine`, and
  `gloursdocker/docker` in the `dev-envs` stages.
- **PostgreSQL and pgAdmin are published on the host** (ports 5432 and 5050), with
  `restart: always`.

Making `docker compose up` start the whole application is
[issue #110](https://github.com/elsacatoire/Gobiloc/issues/110). Production images and the
choice of a host are [issue #111](https://github.com/elsacatoire/Gobiloc/issues/111).

## Before going live

A short list drawn from the [audit](audit/AUDIT.md). The finding ids (S1, C2…) point to it,
and the [plan](audit/PLAN.md) gives the ticket for each. Check each point against the current
code before you rely on it.

**Access control**

- [ ] Membership of the flat is checked on writes, not only on reads (S1,
  [issue #88](https://github.com/elsacatoire/Gobiloc/issues/88)). See
  [Per-flat isolation](architecture.md#per-flat-isolation).
- [ ] Expense payer and amount, and the checklist of a task, are validated (S4, S5).
- [ ] User updates cannot break a password (S3).

**Settings** ([issue #89](https://github.com/elsacatoire/Gobiloc/issues/89))

- [ ] **`DEBUG` is parsed as a boolean.** `settings.py` reads `DEBUG = config("DEBUG")`
  without a cast, so the value is a string, and any non-empty string is true in Python.
  `DEBUG=False` in the environment leaves debug mode on (S2).
- [ ] **`ALLOWED_HOSTS` holds the real host names.** It is `[]` in the code (S8).
- [ ] **CORS allows the real origin of the client.** `CORS_ALLOWED_ORIGINS` is fixed to
  `http://localhost:3000` (S8).
- [ ] HTTPS is forced, cookies are secure, and `STATIC_ROOT` is set, so that
  `manage.py check --deploy` gives no warning (S8).

**Secrets**

- [ ] `SECRET_KEY` and the database password are new, random, and different in each
  environment. They come from the environment of the host, never from a committed file.
- [ ] No value from the repository history is reused. A `.env` file was committed in 2024 and
  is still in the history of this public repository (S13).
- [ ] `server/.env`, the root `.env` and `client/.env.local` stay out of git.

**Tokens and abuse**

- [ ] Token lifetimes are shorter and a logout route blacklists the refresh token (S7).
- [ ] Login, registration and invitation routes are rate limited (S6).

**Client**

- [ ] The API address comes from an environment variable, not from the code (C2).
- [ ] API errors are shown, the flat id follows the logged-in user, and the session survives
  a reload (C1, C3, C4).

**Runtime**

- [ ] The backend runs under a production server, not `runserver` (S8), and the Docker
  images build.
- [ ] Dependencies with known vulnerabilities are updated (audit, section 3).

Progress on all of these is followed in the
[tracking issue #114](https://github.com/elsacatoire/Gobiloc/issues/114).
