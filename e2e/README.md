# End-to-end smoke test

One Playwright scenario over the main journey, in a real browser against the real API:

1. a first account registers and creates a flat;
2. it creates a list with a task, and records an expense of 30 €;
3. it adds a document (a link to a file kept elsewhere), after a link in `http` is refused;
4. it creates an invitation code;
5. a second account registers and joins the flat with the code;
6. both see the list, the expense, the document and the same balances (+15 € and -15 €).

## Run it

The test starts nothing: the app must already run, with the client on
<http://localhost:3000> (`docker compose up --build`, or `make dev`).

```bash
make e2e
```

Playwright needs its browser once: `npx --prefix e2e playwright install chromium`. To use a
Chromium already on the machine instead, give its path in `E2E_BROWSER_PATH`. `E2E_BASE_URL`
changes the address of the client.

## Good to know

- Each run creates two new accounts and one flat, with random names (`e2e-…`) and a random
  password. Nothing is deleted afterwards: run it on a development database only.
- Registration is limited to 10 per hour and per address: the sixth run within an hour fails
  at the registration step. `THROTTLE_REGISTER_IP` in `server/.env` raises the limit.
- CI runs it in the `docker` job, after `docker compose up`.
