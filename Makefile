# Gobiloc: one entry point for the checks and the local stack.
# Backend tasks live in server/Makefile, client tasks in client/package.json.

.DEFAULT_GOAL := help
.PHONY: help install check check-server check-client db dev dev-server dev-client e2e e2e-visual e2e-update

help: ## List the targets
	@grep -E '^[a-z0-9-]+:.*## ' $(MAKEFILE_LIST) | awk -F ':.*## ' '{printf "  %-14s %s\n", $$1, $$2}'

install: ## Install the backend and client dependencies
	$(MAKE) -C server install
	npm --prefix client ci

check: check-server check-client ## Run every check (backend, then client)

check-server: ## Ruff, migrations check and tests
	$(MAKE) -C server check

check-client: ## Type check, ESLint, Biome, i18n check, Jest and build
	npm --prefix client run check

# The database is the one of server/.env. When nothing listens on its host and
# port, the `db` service of compose.yaml is started with the same credentials.
db: ## Start the database, unless one is already listening
	@$(MAKE) -s -C server install
	@if (cd server && .venv/bin/python scripts/wait_for_db.py --probe); then \
		echo "Database already listening: Docker not started."; \
	else \
		POSTGRES_USER="$$(sed -n 's/^DB_USER *= *//p' server/.env)" \
		POSTGRES_PW="$$(sed -n 's/^DB_PASSWORD *= *//p' server/.env)" \
		DB_PORT="$$(sed -n 's/^DB_PORT *= *//p' server/.env)" \
		docker compose -f compose.yaml -f compose.db-port.yaml up --detach db; \
	fi

dev: db ## Database, then backend (:8000) and client (:3000) together
	$(MAKE) -C server migrate
	$(MAKE) -j 2 dev-server dev-client

dev-server:
	$(MAKE) -C server run

dev-client:
	npm --prefix client run dev

# Needs a running stack (`docker compose up` or `make dev`) and a browser for
# Playwright: `npx --prefix e2e playwright install chromium`, once.
e2e: ## End-to-end smoke test against the running app (client on :3000)
	npm --prefix e2e ci
	npm --prefix e2e test

# The screenshots are taken in the Playwright image, so that the browser and the
# fonts are the same here and in CI. Both targets need the stack of
# `docker compose up`: they seed the demo data in its `backend` container, with a
# new random password for the demo accounts, and reach the app through the
# network of the Docker host. See e2e/README.md.
PLAYWRIGHT_VERSION = $(shell sed -n 's/.*"@playwright\/test": "\([^"]*\)".*/\1/p' e2e/package.json)
PLAYWRIGHT_IMAGE = mcr.microsoft.com/playwright:v$(PLAYWRIGHT_VERSION)-noble
# More arguments for `playwright test`: `make e2e-visual PLAYWRIGHT_ARGS=--repeat-each=3`.
PLAYWRIGHT_ARGS ?=

e2e-visual: ## Compare the main pages with the screenshots of e2e/ (compose stack)
	@export DEMO_PASSWORD="$$(openssl rand -hex 16)" && \
	docker compose exec -T -e DEMO_PASSWORD backend python manage.py seed_demo && \
	E2E_DEMO_PASSWORD="$$DEMO_PASSWORD" docker run --rm --network host --ipc host \
		-e E2E_DEMO_PASSWORD -e CI \
		-v "$(CURDIR)/e2e:/e2e" -v /e2e/node_modules -w /e2e \
		$(PLAYWRIGHT_IMAGE) \
		sh -c 'npm ci && npx playwright test --project=visual $(PLAYWRIGHT_ARGS)'

e2e-update: ## Record the screenshots again, after a wanted change of the look
	$(MAKE) e2e-visual PLAYWRIGHT_ARGS=--update-snapshots
