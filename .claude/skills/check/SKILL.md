---
name: check
description: "Run every check of Gobiloc (Ruff, migrations check, backend tests, type check, ESLint, Biome, i18n check, colours check, Jest, client build) and sum up what breaks, by tool, with file and line. Use before opening a pull request, after a change, when CI is red, or when someone asks whether the checks pass or runs /check. It reports only: no fix unless asked."
argument-hint: "[server | client]  (empty: both)"
allowed-tools: Read, Grep, Glob, Bash(make:*), Bash(npm --prefix client run:*), Bash(git status:*), Bash(git diff:*)
---

# Check: run everything, report what breaks

Do not fix anything unless the user asks. Do not run `format` targets: they rewrite files.

1. **Scope.** `$ARGUMENTS` is `server`, `client` or empty (both).

2. **Backend.** Run the parts one by one, so that a failure does not hide the next ones:

   ```bash
   make -C server lint
   make -C server migrations-check
   make -C server test
   ```

   `migrations-check` and `test` need `server/.env` and a running database. When `server/.env`
   is missing or the database does not answer, say so and report these two as "not run", not
   as failed. Do not create `server/.env` and do not start Docker here (that is `/dev-up`).

3. **Client.** Same, one by one:

   ```bash
   npm --prefix client run typecheck
   npm --prefix client run lint
   npm --prefix client run format:check
   npm --prefix client run i18n:check
   npm --prefix client run colours:check
   npm --prefix client run test
   npm --prefix client run build
   ```

   When `client/node_modules` is missing, say that `make install` is needed and stop the
   client part.

4. **Report.** One line per tool: passed, failed, or not run (with the reason). Then, for each
   tool that failed, the findings as `path/file:line`, the rule or the test name, and the
   message in a few words. Group repeated findings. Quote the error text, do not paraphrase a
   stack trace.

5. **Verdict.** Say whether `make check` would pass. When everything passed, say so in one
   line. Offer to fix; wait for the answer.
