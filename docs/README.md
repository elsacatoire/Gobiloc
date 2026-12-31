# Gobiloc documentation

Gobiloc is a web app for people who share a flat: a Next.js client (`client/`) and a Django
REST API (`server/`) backed by PostgreSQL. The [root README](../README.md) gives the overview.

| Page | Read it to |
|---|---|
| [getting-started.md](getting-started.md) | Install and run the project, learn the commands, find your way in the folders |
| [architecture.md](architecture.md) | Understand the data model, the JWT authentication and the per-flat isolation rule |
| [api.md](api.md) | Look up a route: method, path, fields, errors |
| [i18n.md](i18n.md) | Add or change an interface text, add a language |
| [design/additional-budgets.md](design/additional-budgets.md) | Read what was decided for additional budgets (main budget, deletion, balance per budget) and what is left to the product owner |
| [design/inclusive-writing.md](design/inclusive-writing.md) | Read why inclusive writing is an option and why the API sends error codes: the decisions, built since (#176 to #184) |
| [design/browser-storage.md](design/browser-storage.md) | Know what the app keeps in the browser (cookies, `localStorage`, `sessionStorage`), why, and what is proposed next |
| [design/flat-documents.md](design/flat-documents.md) | Read the design of the documents page: links to files kept elsewhere, the rules on the link, what is left out |
| [design/flat-setup.md](design/flat-setup.md) | Read the design of the form that creates a flat and invites its flatmates, and why it has no search for users |
| [design/installable-app.md](design/installable-app.md) | Read the evaluation of Gobiloc as an app one can install (PWA): what it brings, what it takes, the alternatives |
| [design/pagination.md](design/pagination.md) | Read whether the API should answer in pages: how each list grows, the measures, what to do first |
| [design/form-handling.md](design/form-handling.md) | Read whether the forms of the client need a library: what is repeated today, the options tried, the recommendation |
| [design/leaving-a-flat.md](design/leaving-a-flat.md) | Read what a departure changes for each feature, why the balances are wrong after one, and what is proposed |
| [deployment.md](deployment.md) | Know the state of CI, environment variables and Docker, and what is missing before going live |
| [decisions.md](decisions.md) | See what was decided, what waits for an answer and what is put off, before asking again |
| [design/landlord-app.md](design/landlord-app.md) | Read what an app for landlords would take, what the law asks, and the small step to start with |
| [roadmap.md](roadmap.md) | Choose what to build next: each idea with its size, its cost and what it needs |
| [audit/2026-12-security-and-upgrade.md](audit/2026-12-security-and-upgrade.md) | Read the first audit, of December 2026: security, client, dependencies, tests. Closed |
| [audit/2026-12-security-and-upgrade-plan.md](audit/2026-12-security-and-upgrade-plan.md) | Read the 33 tickets that came out of it. Closed: all are done |
| [audit/2026-12-styling.md](audit/2026-12-styling.md) | Read the audit of styling, theming and UI structure (issue #203), with the issues it proposes |
| [audit/2026-12-clean-code.md](audit/2026-12-clean-code.md) | Read the clean-code and architecture audit of `main` at `ee5ff15`: duplicated logic, naming, stale docs, the AI setup, and twelve proposed issues |
| [audit/2026-12-api-calls.md](audit/2026-12-api-calls.md) | Read which calls the client makes to the API, how a visit went from 22 to 10, and which routes would save more |
| [audit/2026-12-react-rendering.md](audit/2026-12-react-rendering.md) | Read what React rendered for nothing, and why the React Compiler does the memoization |
| [audit/2026-12-server-code.md](audit/2026-12-server-code.md) | Read how the server compares with the usual practices of Django and DRF, what was fixed, and what is left to decide |

The first audit and its plan describe `main` at commit `0b7b61a`; the styling audit and the
clean-code audit describe `ee5ff15`. The other pages describe the current code.

Work is tracked in GitHub issues. The entry point is the
[tracking issue #114](https://github.com/elsacatoire/Gobiloc/issues/114).
