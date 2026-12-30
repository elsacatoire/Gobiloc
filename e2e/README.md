# End-to-end tests

Playwright specs, in a real browser against a running app: two scenarios against the real
API, and screenshots of the main pages.

## Scenarios

`tests/smoke.spec.ts`, the main journey:

1. a first account registers and creates a flat;
2. it creates a list with a task, and records an expense of 30 €;
3. it adds a document (a link to a file kept elsewhere), after a link in `http` is refused;
4. it creates an invitation code;
5. a second account registers and joins the flat with the code;
6. both see the list, the expense, the document and the same balances (+15 € and -15 €).

`tests/flat-setup.spec.ts`, the entry of a group
([design](../docs/design/flat-setup.md)):

1. an account fills one form: the flat, and two people to invite;
2. it gets one invitation link per person;
3. a second browser opens a link, registers, finds the code filled in and accepts;
4. the first account sees the newcomer.

`tests/helpers.ts` holds what both share (random accounts, registration).

### Run it

The test starts nothing: the app must already run, with the client on
<http://localhost:3000> (`docker compose up --build`, or `make dev`).

```bash
make e2e
```

Playwright needs its browser once: `npx --prefix e2e playwright install chromium`. To use a
Chromium already on the machine instead, give its path in `E2E_BROWSER_PATH`. `E2E_BASE_URL`
changes the address of the client. `make e2e` runs the two scenarios, not the screenshots.

### Good to know

- Each run creates four new accounts and two flats, with random names (`e2e-…`) and a random
  password. Nothing is deleted afterwards: run it on a development database only.
- Registration is limited to 10 per hour and per address: the third run within an hour fails
  at the registration step. `THROTTLE_REGISTER_IP` in `server/.env` raises the limit.
- CI runs it in the `docker` job, after `docker compose up`.

## Screenshots

`tests/visual.spec.ts` takes a screenshot of `/login`, `/login/user`, `/register`, the home
page without and with a flat, `/list`, one list, `/budget`, `/profile` and `/gobiloc`, at
390×844 and 1280×800, in the light and the dark theme, and compares each with the image of the same name in
`tests/__screenshots__/linux/`. A page that looks different fails the `docker` job of CI until
its image is recorded again: the reviewer sees what moved.

The pages show the demo data (`seed_demo`): `alice@demo.gobiloc.test` for the flat,
`dave@demo.gobiloc.test` for the account without one. To give the same picture on each run,
the spec fixes the clock of the browser, replaces the dates that come from the day the seed
runs (`updated_at` of a list, `away_until` of a flatmate, `date_joined` of an account) in the
answers of the API, and
Playwright stops the animations. The invitation code is not on a page until it is asked for.

### One system: Linux, in the Playwright image

A page is not drawn the same on Linux and on macOS (fonts, anti-aliasing), so the images are
kept per system and only `linux` is in the repository. They are recorded and compared in the
Playwright Docker image of the version in `package.json`, here and in CI:

```bash
docker compose up --build --detach
make e2e-visual     # compare
make e2e-update     # record again
```

Both seed the demo data in the `backend` container first, with a new random password for
the demo accounts (yours stops working: run `make -C server seed` again). They reach the app
through the network of the Docker host (`--network host`), so the app must run in
`docker compose`, in the same Docker.

The images of record are the ones CI makes. `make e2e-update` gives the same on a Linux
x86-64 machine; on a Mac with an Apple chip the image runs as arm64 and a few pixels may
differ: use it to try, and take the images to commit from CI.

### When the look changes

1. Push the change. The `docker` job fails at "Visual check" and uploads two artifacts:
   `visual-diff` (expected, actual and diff image of each page that moved) and
   `visual-baselines` (every page, recorded again in the same job and checked with three more
   runs; the summary of the run says if they gave a diff).
2. Look at `visual-diff`. If the change is the one you wanted, take the new images and
   commit them with the change:

   ```bash
   gh run download <run id> --name visual-baselines --dir e2e/tests/__screenshots__/linux
   git add e2e/tests/__screenshots__/linux
   ```

   The summary of the run gives the command with its id. A page removed from the spec keeps
   its image: delete it by hand.

As long as the folder holds no image, the check is skipped and the job only records them,
without failing: this is how the first ones are made.

### Without Docker

`E2E_DEMO_PASSWORD=<password of the demo accounts> npm --prefix e2e run test:visual` runs the
spec against the app on :3000 with the browser of the machine. Its images go to
`tests/__screenshots__/<system>/`, ignored by git: the first run records them and fails, the
next ones compare. Handy to see what a change moves before pushing; it says nothing about
the images of CI.

### Good to know

- A phone screenshot is as tall as the screen: the pages scroll inside their frame, so what
  is below the fold is not in the picture.
- CI runs the app with `next dev`; `tests/visual.css` hides its indicator.
- The spec logs in once per account and per run: the API allows 10 logins per hour on one
  account (`THROTTLE_LOGIN_ACCOUNT`).
- A new page: add it to the spec, wait for a text that shows its data is loaded, then record.
