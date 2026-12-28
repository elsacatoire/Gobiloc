# Deployment

## Current state

**Gobiloc is not deployed.** There is no hosted instance. A setup for Render is ready
([On Render](#on-render)) but no account uses it. Production images exist and were run locally: see
[Production images](#production-images). The application runs on a developer's machine only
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

It has three jobs. The first two run what `make check` runs, one step per check, so that the
list of checks lives in `server/Makefile` and `client/package.json` only:

| Job | Runs on | Steps |
|---|---|---|
| `server` | Ubuntu, Python 3.11, with a `postgres:16` service container | `make install`, then each target of `make check`, in `server/` |
| `client` | Ubuntu, Node 24 | `npm ci`, then each script of `npm run check`, in `client/` |
| `docker` | Ubuntu, Docker | `docker compose up --build`, waits for the API and the client, then the end-to-end scenarios and the screenshot check of [`e2e/`](../e2e/README.md). Builds and starts the two production images too |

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
| `TRUST_PROXY_HEADERS` | `False` | `True` behind a reverse proxy that ends HTTPS: Django then reads `X-Forwarded-Proto` to know the request was secure. Only when the proxy sets that header itself |
| `NUM_PROXIES` | `0` | How many reverse proxies add an address to `X-Forwarded-For`. The rate limits per address read the client's address from it. `0`: the header is ignored and the address of the connection counts, which behind a proxy is the proxy's, the same for everyone. Too high, a client can forge its address and escape the limits |
| `DB_SSLMODE` | Empty | `require` for a hosted database: a connection that is not encrypted is refused. Empty, the driver decides |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000` | Origins of the clients allowed to call the API (`scheme://host:port`), separated by commas |
| `THROTTLE_LOGIN_IP` | `20/min` | Logins per client address |
| `THROTTLE_LOGIN_ACCOUNT` | `10/hour` | Logins per account, from any address |
| `THROTTLE_REGISTER_IP` | `10/hour` | Registrations per client address |
| `THROTTLE_ACCEPT_INVITE_IP` | `20/hour` | Invitation acceptances per client address |
| `THROTTLE_ACCEPT_INVITE_USER` | `10/hour` | Invitation acceptances per user |
| `THROTTLE_PROFILE_SUGGESTION_USER` | `5/day` | Suggestions sent from the profile, per user |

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

`compose.yaml` is for local development only. Each Dockerfile also has a `production` stage:
see [Production images](#production-images).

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
| `backend` | Built from `server/Dockerfile`, stage `dev` | 8000 | Waits for `db`, runs `migrate`, then `runserver`. `DEBUG` is on |
| `frontend` | Built from `client/Dockerfile`, stage `dev` | 3000 | `next dev` |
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

Each Dockerfile builds two images, chosen with `--target`:

| File | Stage `dev` | Stage `production` (the default) |
|---|---|---|
| `server/Dockerfile` (`python:3.11-slim`) | `migrate`, then Django's development server | Gunicorn on `PORT` (8000) with `WEB_CONCURRENCY` workers (3), static files collected, user `gobiloc` |
| `client/Dockerfile` (`node:24-slim`) | `next dev` | `node server.js` on the standalone build, user `node` |

`server/.dockerignore` and `client/.dockerignore` keep `.env` files, installed packages and
caches out of the images.

CI builds the `dev` images, starts the stack and runs the end-to-end smoke test on it on each
pull request (job `docker`). It then
builds the `production` images and starts them once, to see the API and the client answer.

## Production images

The images run on any host that provides what is listed below. A ready-made setup exists for
one: see [On Render](#on-render).

### What a host must provide

- Two long-running processes (the API and the client), from Docker images or not.
- A PostgreSQL database.
- HTTPS in front of both, ended by the host's proxy.
- Environment variables for the API, set outside the repository.

A shared web hosting (PHP and static files) cannot run Gobiloc. A small virtual machine with
Docker and a reverse proxy can, and so can a platform that runs containers with a managed
PostgreSQL.

### Build

```bash
docker build --target production --tag gobiloc-api server
```

```bash
docker build --target production --build-arg NEXT_PUBLIC_API_URL=https://<api host> --tag gobiloc-client client
```

The address of the API is written into the client's JavaScript when the image is built: one
client image per API address. The build stops when the argument is missing.

### Run

**API** (port 8000). Variables, all described [above](#serverenvexample--serverenv):

| Variable | Value in production |
|---|---|
| `SECRET_KEY` | A new random value of 50 characters or more |
| `DEBUG` | Absent, or `False` |
| `ALLOWED_HOSTS` | The host name of the API |
| `CORS_ALLOWED_ORIGINS` | The origin of the client, for example `https://gobiloc.example.org` |
| `TRUST_PROXY_HEADERS` | `True` when the host's proxy ends HTTPS (the usual case). Without it the HTTPS redirect loops |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` | The database of the host |

**Client** (port 3000). No variable at run time.

### Deploy steps

1. Build and publish both images.
2. Apply the migrations with the new API image, before starting it:
   `python manage.py migrate` in a one-off container with the API variables. The image does
   not run them at start, so that two instances never migrate at the same time.
3. Start the API, then the client.
4. First deployment only: create an administrator with `python manage.py createsuperuser`
   in a container of the API.

The API image serves its own static files (the admin site and the browsable API) with
WhiteNoise: no separate static server is needed.

### Checked, and not

Both images were built and run on a developer's machine against a throwaway database, with
`DEBUG` off: the migrations applied, a plain HTTP request was redirected to HTTPS, a request
marked as HTTPS by `X-Forwarded-Proto` reached the API, the admin style sheet and a page and
a picture of the client were served, and both containers ran as a non-root user. Nothing was
run on a real host or behind a real proxy.

## On Render

`render.yaml`, at the root, is a Render Blueprint: it describes the API and the client as two
free web services in Frankfurt, each built from the last stage (`production`) of its
Dockerfile. Nothing is deployed until someone creates the Blueprint in a Render account.

### What the free plan means

- **A service sleeps after 15 minutes without a visit**, and the next visit waits about one
  minute while it starts. The API and the client sleep separately. A sleeping service uses no
  machine: that is the point of the plan, and the price of it.
- **750 hours a month** for the whole workspace, enough for two services that sleep.
- **0.1 CPU and 512 MB**: the API runs one Gunicorn worker (`WEB_CONCURRENCY=1`).
- **No deploy step**: the migrations run in the start command of the API, before Gunicorn.
  Fine with one instance; with several, move them to a pre-deploy command (paid plans).
- **The rate limits are counted in memory**: they start again from zero each time the API
  wakes up.

A paid instance (the smallest one) does not sleep; nothing else changes in this file but
`plan`.

### The database is elsewhere

A free Render database is deleted 30 days after its creation, so `render.yaml` declares none.
Any hosted PostgreSQL works; [Neon](https://neon.com) has a free plan that does not expire
(1 GB; it also sleeps, after 5 minutes without a query, and wakes at the next one). Choose a
region close to Frankfurt.
Create the database there first and keep its host, name, user and password at hand.

### First deployment

1. Create the PostgreSQL database (see above).
2. In Render: **New > Blueprint**, choose this repository. Render reads `render.yaml` and asks
   for the values marked `sync: false`:

   | Service | Variable | Value |
   |---|---|---|
   | `gobiloc-api` | `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_PORT` | Those of the database (`DB_PORT` is `5432`) |
   | `gobiloc-api` | `ALLOWED_HOSTS` | The host name of the API, for example `gobiloc-api.onrender.com` |
   | `gobiloc-api` | `CORS_ALLOWED_ORIGINS` | The origin of the client, for example `https://gobiloc-client.onrender.com` |
   | `gobiloc-client` | `NEXT_PUBLIC_API_URL` | The address of the API, for example `https://gobiloc-api.onrender.com` |

   Render gives each service the address `https://<name>.onrender.com` when the name is free,
   and another one when it is taken: read the real addresses on the two service pages, then
   correct the three values if they differ. `SECRET_KEY` is generated by Render.
3. Changing `NEXT_PUBLIC_API_URL` needs a new build of the client (**Manual Deploy**), not a
   restart: the address is written into its JavaScript.
4. Create an administrator. The free plan has no shell: run `createsuperuser` from a
   developer's machine, with a `server/.env` that points to the hosted database
   (`DB_SSLMODE=require`), and remove that `.env` afterwards.

5. Set `NUM_PROXIES` on `gobiloc-api`. Without it, all visitors share one counter (20 logins a
   minute and 10 registrations an hour for the whole app): safe, but too strict once people
   use it. The number of proxies in front of a Render service was not checked. To find it,
   log the `X-Forwarded-For` of one request sent with a made-up value in that header: the
   number is how many addresses come after the made-up one.

After that, each merge on `main` is deployed once the checks pass
(`autoDeployTrigger: checksPass`).

### Not checked

`render.yaml` was never loaded by Render: no account was created. Its start command was run
on a developer's machine (migrations, Gunicorn on the given port, HTTPS redirect behind a
proxy header), and CI builds and starts the two images. The connection to a hosted database
with `DB_SSLMODE=require` is covered by a test of the setting only.

## Before going live

A list drawn from the [first audit](audit/2026-12-security-and-upgrade.md). The finding ids
(S1, C2…) point to it, and its [plan](audit/2026-12-security-and-upgrade-plan.md) gives the
ticket for each. That audit is a closed record of an older commit: the first part below says
what the code has fixed since.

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
- [ ] The server is reached over HTTPS. Behind a proxy that ends TLS, set
  `TRUST_PROXY_HEADERS=True`, or the HTTPS redirect loops.
- [ ] HSTS with preload is a long commitment for the whole domain. Check that every
  subdomain serves HTTPS before the first production request.
- [x] The static files of the admin site are collected in the production image and served
  by WhiteNoise.
- [ ] A host is chosen ([issue #111](https://github.com/elsacatoire/Gobiloc/issues/111)).
- [ ] **A shared cache for the rate limits.** The counters live in Django's cache, and the
  settings define none, so Django uses its in-memory cache: one counter per process. With
  several workers, each one counts alone and the real limit is multiplied (the production
image starts 3). Configure a shared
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
