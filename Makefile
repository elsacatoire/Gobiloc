# Gobiloc: one entry point for the checks and the local stack.
# Backend tasks live in server/Makefile, client tasks in client/package.json.

.DEFAULT_GOAL := help
.PHONY: help install check check-server check-client db dev dev-server dev-client e2e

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
