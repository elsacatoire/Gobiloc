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

The workflow checks the code and that the Docker development stack starts. It deploys nothing.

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

Optional, read by `compose.yaml` only: every variable has a development default. `make dev`
does not need it: it passes the database user, password and port of `server/.env` to Docker.

| Variable | Use | Default |
|---|---|---|
| `POSTGRES_USER` | User of the PostgreSQL container | `gobiloc` |
| `POSTGRES_PW` | Password of that user | A development-only value |
| `SECRET_KEY` | Django secret key of the `backend` container | A development-only value |
| `PGADMIN_MAIL` | Login of the pgAdmin container | None: needed for the `tools` profile |
| `PGADMIN_PW` | Password of pgAdmin | None: needed for the `tools` profile |

### `client/.env.example` → `client/.env.local`

| Variable | Meaning |
|---|---|
| `NEXT_PUBLIC_API_URL` | Address of the API server, without `/api/v1`, for example `https://api.example.org` |

Next.js writes the value into the JavaScript bundle when it builds: set it before
`npm run build`, and rebuild to change it. `client/.env.development` gives
`http://localhost:8000` to `npm run dev`; a production build has no default.

## Docker

The Docker files are for local development only. No production image exists yet
([issue #111](https://github.com/elsacatoire/Gobiloc/issues/111)).

```bash
docker compose up --build
```

starts the database, the API and the client from a fresh clone, with no `.env` file. The
client is on <http://localhost:3000>, the API on <http://localhost:8000/api/v1/>. The
migrations are applied each time the `backend` container starts.

### `compose.yaml` (root)

| Service | Image or build | Port on the host | Notes |
|---|---|---|---|
| `db` | `postgres:16` | None | Database `gobiloc`, kept in the volume `postgres_data`. Has a health check |
| `backend` | Built from `server/Dockerfile` | 8000 | Waits for `db`, runs `migrate`, then `runserver`. `DEBUG` is on |
| `frontend` | Built from `client/Dockerfile` | 3000 | `next dev` |
| `pgadmin` | `dpage/pgadmin4:9` | 5050 | Only with `docker compose --profile tools up`. Needs `PGADMIN_MAIL` and `PGADMIN_PW` |

`server/` and `client/` are mounted in their containers, so both servers reload when a file
changes. The packages are those of the images: after a change of `requirements.txt` or
`package.json`, rebuild with `docker compose up --build`.

The database is not reachable from the host. `compose.db-port.yaml` publishes it, for a
server that runs outside Docker; `make db` (and so `make dev`) uses it:

```bash
docker compose -f compose.yaml -f compose.db-port.yaml up --detach db
```

To start again from an empty database: `docker compose down --volumes`. Do it too when the
user or the password changes: PostgreSQL only reads them when it creates the volume.

To fill the database with the demo data, with a password of your choice in `DEMO_PASSWORD`:

```bash
docker compose exec -e DEMO_PASSWORD backend python manage.py seed_demo
```

### Dockerfiles

- **`server/Dockerfile`**: `python:3.11-slim`, installs `requirements.txt`, and starts
  Django's development server after the migrations.
- **`client/Dockerfile`**: `node:24-slim`, `npm ci`, and `next dev`.
- **`server/.dockerignore`** and **`client/.dockerignore`** keep `.env` files, installed
  packages and caches out of the images.

CI builds both images and starts the stack on each pull request (job `docker`).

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

- [x] A member can leave a flat, and a flat with no member left is deleted (S12).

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
