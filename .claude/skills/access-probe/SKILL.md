---
name: access-probe
description: "Replay authorization probes on every route under /flat/<id>/ of the Gobiloc API and list the ones a user of another flat can read or change. Use after adding or changing a view, a permission or a URL, before a pull request that touches the API, when someone asks whether the API leaks between flats, or runs /access-probe. Defensive check of the project's own API, on the local database, rolled back."
allowed-tools: Read, Grep, Glob, Bash(make -C server probe), Bash(git status:*), Bash(git diff:*)
---

# Access probe: who can reach another flat's data

The probe is the management command `server/api/management/commands/access_probe.py`. It runs
on the local development database only, never on a deployed one, and refuses to run when
`DEBUG` is off.

1. **Requirements.** `server/.env` exists and its database answers (`/dev-up` otherwise). The
   migrations are applied.

2. **Run.**

   ```bash
   make -C server probe
   ```

   The command creates two flats with one user each, and data in the first flat. It finds the
   routes under `/flat/<id>/` in the URL configuration, then sends GET, POST, PATCH and DELETE
   to each as the user of the other flat. All of it happens in one transaction that is rolled
   back: no data is left (id sequences move forward, nothing else).

3. **Read the table.** One line per route and method:

   | Verdict | Status | Meaning |
   |---|---|---|
   | `blocked` | 401, 403, 404 | The non-member was refused |
   | `n/a` | 405 | The route does not have this method |
   | `OPEN` | anything else | The request went past the access check. 2xx: it read or wrote. 400: it was refused for its content only. 500: the view crashed before refusing |

   Exit code 0: all blocked. 1: at least one `OPEN`, or a route "Not probed". 2: the probe
   could not run (`DEBUG` off, no route found, or the member could not read its own flat).

4. **Explain each `OPEN` line.** Open the view (`server/api/views/`) and say why: most often
   the viewset does not list `IsFlatMember` (`server/api/permissions.py`) in its
   `permission_classes`, or checks membership in `get_queryset` only, which DRF does not call
   on `create`. Give `path/file.py:line`.

5. **Not probed.** A route listed as "Not probed" has a URL parameter or a model the command
   has no test value for. Add it to the command (`parents`, `details`, `bodies`), then run
   again.

6. **Report.** The `OPEN` lines first, each with its cause and the fix in one sentence, then
   the count of blocked ones. Do not fix unless asked. Each fix comes with a test for the
   "member of another flat" case (`.claude/rules/backend.md`).

Limits: the probe covers the routes with a flat id in the URL, as a member of another flat.
It does not test anonymous access, the `user`, `accept-invite` and `token` routes, or ids of
another flat sent in the body of a request to one's own flat.
