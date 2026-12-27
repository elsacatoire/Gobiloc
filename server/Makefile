# Backend tasks. Run from server/ (or `make -C server <target>`).
# The settings read server/.env: copy .env.example to .env first.

# Python 3.11 is the version of CI and of the Docker image.
PYTHON ?= $(shell command -v python3.11 || command -v python3.12 || command -v python3)
VENV ?= .venv
BIN := $(VENV)/bin

.DEFAULT_GOAL := help
.PHONY: help install lint format test migrate migrations-check wait-db run check seed probe audit error-codes

help: ## List the targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F ':.*## ' '{printf "  %-18s %s\n", $$1, $$2}'

$(VENV)/.installed: requirements.txt requirements-dev.txt
	$(PYTHON) -m venv $(VENV)
	$(BIN)/python -m pip install --quiet -r requirements-dev.txt
	@touch $@

install: $(VENV)/.installed ## Create .venv and install the requirements

lint: install ## Ruff: lint and check the format
	$(BIN)/ruff check .
	$(BIN)/ruff format --check .

format: install ## Ruff: apply safe fixes and format
	$(BIN)/ruff check --fix .
	$(BIN)/ruff format .

wait-db: install ## Wait until the database of .env accepts connections
	@$(BIN)/python scripts/wait_for_db.py

migrate: install wait-db ## Apply the migrations
	$(BIN)/python manage.py migrate

migrations-check: install ## Fail when a model change has no migration
	$(BIN)/python manage.py makemigrations --check --dry-run

test: install ## Run the test suite (needs the database of .env)
	$(BIN)/python manage.py test

run: install ## Start the development server on http://localhost:8000
	$(BIN)/python manage.py runserver

seed: install ## Create the demo data: 2 flats, 3 accounts (needs DEMO_PASSWORD)
	$(BIN)/python manage.py seed_demo

probe: install ## List the /flat/<id>/ routes a non-member can use (rolled back)
	$(BIN)/python manage.py access_probe

error-codes: install ## Write api/error_codes.json, the list the client tests read
	$(BIN)/python manage.py export_error_codes

check: lint migrations-check test ## Everything CI checks on the backend

audit: install ## pip-audit: known vulnerabilities in the runtime requirements
	$(BIN)/pip-audit -r requirements.txt
