# Deployment

## Current state

**Gobiloc is not deployed.** There is no hosted instance, no deployment pipeline, and no
hosting has been chosen. The application runs on a developer's machine only
(see [getting-started.md](getting-started.md)).

It is also not ready to be deployed. What is left is in [Before going live](#before-going-live).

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

Read by `server/gobiloc/settings.py` through `python-decouple`.

Required. Django does not start when one is missing:

| Variable | Use |
|---|---|
| `SECRET_KEY` | Django secret key. It also signs the JWT tokens |
| `DB_NAME` | PostgreSQL database name |
| `DB_USER` | PostgreSQL user |
| `DB_PASSWORD` | PostgreSQL password |
| `DB_HOST` | PostgreSQL host |
| `DB_PORT` | PostgreSQL port |

Optional, with a default made for local development:

| Variable | Default | Use |
|---|---|---|
| `DEBUG` | `False` | Debug mode, parsed as a boolean (`True`, `False`, `1`, `0`…). Off, it also turns on the HTTPS redirect, secure cookies and HSTS |
| `ALLOWED_HOSTS` | `localhost,127.0.0.1` | Host names the API answers to, separated by commas |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000` | Origins of the clients allowed to call the API (`scheme://host:port`), separated by commas |
| `THROTTLE_LOGIN_IP` | `20/min` | Logins per client address |
| `THROTTLE_LOGIN_ACCOUNT` | `10/hour` | Logins per account, from any address |
| `THROTTLE_REGISTER_IP` | `10/hour` | Registrations per client address |
| `THROTTLE_ACCEPT_INVITE_IP` | `20/hour` | Invitation acceptances per client address |
| `THROTTLE_ACCEPT_INVITE_USER` | `10/hour` | Invitation acceptances per user |

A rate is written `<number>/<sec|min|hour|day>`. The routes they protect are in
[api.md](api.md#rate-limits).

Because `DEBUG` is `False` by default, a local `server/.env` must say `DEBUG=True`. Without
it, the development server redirects every request to HTTPS, which it does not serve.

The token lifetimes are not read from the environment. They are written in `SIMPLE_JWT`:
15 minutes for an access token, 30 days for a refresh token.

The two development commands, `seed_demo` and `access_probe`, refuse to run when `DEBUG` is
off. `seed_demo` reads one more variable, `DEMO_PASSWORD`, from the shell and not from
`server/.env`.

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

| Variable | Meaning |
|---|---|
| `NEXT_PUBLIC_API_URL` | Address of the API server, without `/api/v1`, for example `https://api.example.org` |

Next.js writes the value into the JavaScript bundle when it builds: set it before
`npm run build`, and rebuild to change it. `client/.env.development` gives
`http://localhost:8000` to `npm run dev`; a production build has no default.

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
  variables, so Django cannot start in that container as it is. With `DEBUG` off by default,
  it would also redirect to HTTPS.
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

A list drawn from the [audit](audit/AUDIT.md). The finding ids (S1, C2…) point to it, and the
[plan](audit/PLAN.md) gives the ticket for each. The audit is a snapshot of an older commit:
the first part below says what the code has fixed since.

### Fixed in the code

- **Access control.** Membership of the flat is checked on every action, writes included
  (S1). The payer and the amount of an expense are validated, and a task stays in its
  checklist (S4, S5). See [Per-flat isolation](architecture.md#per-flat-isolation).
- **`DEBUG`** is parsed as a boolean and is off by default (S2).
- **`ALLOWED_HOSTS` and `CORS_ALLOWED_ORIGINS`** come from the environment (S8).
- **HTTPS.** With `DEBUG` off, Django redirects to HTTPS, marks the session and CSRF cookies
  as secure, and sends HSTS for one year, subdomains and preload included (S8).
- **Passwords and e-mails.** A user update cannot write a password; a dedicated route changes
  it. E-mails are compared without case (S3, S11).
- **Rate limits** on login, registration and invitation acceptance (S6).
- **Tokens.** 15 minutes and 30 days, and a logout route that blacklists the refresh token
  (S7).
- **Invitations.** Random codes from `secrets`, no e-mail in the response, expired codes
  deleted (S10). A code can still be used by several people during its 7 days.
- **Balances** count the expenses of the flat only (S9).

### Still to do

**Settings on the host**

- [ ] `DEBUG` is absent or `False`.
- [ ] `ALLOWED_HOSTS` holds the real host names, and `CORS_ALLOWED_ORIGINS` the real origin
  of the client. The defaults only allow a local machine.
- [ ] The server is reached over HTTPS. Behind a proxy that ends TLS, Django must be told
  which header marks a secure request: `settings.py` does not set
  `SECURE_PROXY_SSL_HEADER`, and the HTTPS redirect loops without it.
- [ ] HSTS with preload is a long commitment for the whole domain. Check that every
  subdomain serves HTTPS before the first production request.
- [ ] `STATIC_ROOT` is not set, so the admin site's static files cannot be collected.
- [ ] **A shared cache for the rate limits.** The counters live in Django's cache, and the
  settings define none, so Django uses its in-memory cache: one counter per process. With
  several workers, each one counts alone and the real limit is multiplied. Configure a shared
  cache (Redis, Memcached), as `server/api/throttles.py` says.
- [ ] The address used for the per-address limits is the one Django sees. Behind a proxy,
  check that it is the client's and not the proxy's.

**Secrets**

- [ ] `SECRET_KEY` and the database password are new, random, and different in each
  environment. They come from the environment of the host, never from a committed file.
- [ ] No value from the repository history is reused. A `.env` file was committed in 2024 and
  is still in the history of this public repository (S13).
- [ ] `server/.env`, the root `.env` and `client/.env.local` stay out of git.

**Accounts**

- [ ] Deleting an account leaves its flat in the database, and there is no route to leave a
  flat (S12).

**Client**

- [x] The API address comes from `NEXT_PUBLIC_API_URL`, not from the code (C2).
- [x] API errors are shown, the flat id follows the logged-in user, and the session survives
  a reload (C1, C3, C4).
- [x] A refused token refresh sends the user to the login page (C10).

**Runtime**

- [ ] The backend runs under a production server, not `runserver` (S8), and the Docker
  images build.
- [ ] Dependencies with known vulnerabilities are updated (audit, section 3).

Progress on all of these is followed in the
[tracking issue #114](https://github.com/elsacatoire/Gobiloc/issues/114).
