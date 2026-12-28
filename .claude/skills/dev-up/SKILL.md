---
name: dev-up
description: "Start Gobiloc locally: the database, the migrations, demo data (2 flats, 4 accounts), then the API on :8000 and the client on :3000. Use when someone wants to run, start, open or try the app, needs demo accounts, or runs /dev-up."
allowed-tools: Read, Bash(make:*), Bash(npm --prefix client run:*), Bash(test:*), Bash(docker compose ps:*)
---

# Dev up: database, demo data, API, client

1. **Settings.** `server/.env` must exist. When it is missing, stop and ask the user to create
   it (`cp server/.env.example server/.env`, then fill it in, with `DEBUG=True`). Never write
   secret values yourself and never print the content of `server/.env`.

2. **Dependencies.** `make install` (backend virtual environment, client packages). Skip it
   when `server/.venv` and `client/node_modules` exist.

3. **Database.** `make db`. It uses the database of `server/.env`; when nothing listens there,
   it starts the `db` service of `compose.yaml` with Docker.

4. **Migrations.** `make -C server migrate`.

5. **Demo data.** The command needs one password for the 4 accounts, from the `DEMO_PASSWORD`
   environment variable. When it is not set, ask the user to choose one (8 characters or more,
   not a common word, not only digits). Do not invent one and do not write it in a file.

   ```bash
   DEMO_PASSWORD=<their password> make -C server seed
   ```

   The command is safe to run again: it reuses what exists. It refuses to run when `DEBUG` is
   off. It creates:

   | Account (email) | Flat |
   |---|---|
   | `alice@demo.gobiloc.test` | Demo flat A (a checklist with 3 tasks, a budget with 3 expenses) |
   | `bob@demo.gobiloc.test` | Demo flat A |
   | `carol@demo.gobiloc.test` | Demo flat B (empty) |
   | `dave@demo.gobiloc.test` | None: the home page of a new account |

6. **Start.** Start the two servers of `.claude/launch.json`: `server` (port 8000) and `client`
   (port 3000). In a plain terminal, `make dev` does steps 3, 4 and 6 at once and stays in the
   foreground.

7. **Check and report.** Open <http://localhost:3000> and check that the login page answers.
   Give the user the two addresses and the three emails. Do not repeat the password.
