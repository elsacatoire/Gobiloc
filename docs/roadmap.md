# Roadmap

What Gobiloc does today, what is planned, and where the work is tracked.

All the work is followed in one place: the
[tracking issue #114](https://github.com/elsacatoire/Gobiloc/issues/114).

## What exists today

| Feature | State |
|---|---|
| Sign up, log in (JWT) | Works |
| Flat: create one and invite its flatmates in one form, join with an invitation link or code, list of flatmates | Works ([design](design/flat-setup.md)) |
| Checklists and tasks | Works |
| Budget: expenses and balance between flatmates | Works. Each flat gets its main budget when it is created; the flatmates can open additional budgets, each with its own currency and balance |
| Documents: links to the files of the flat, kept in the flatmates' own storage | Works. Links only: no upload, no preview ([design](design/flat-documents.md)) |
| Profile | Partly: display only |

"Works" means the feature exists in the code. The [audit](audit/AUDIT.md) lists the bugs and
security problems found in these features. The application is not ready for real users.

## First: repair what exists

Before any new feature, the [plan](audit/PLAN.md) repairs the existing application in 33
tickets, in this order:

1. Foundation: checks, CI, README, this documentation.
2. Backend security, starting with the
   [per-flat isolation on writes](architecture.md#per-flat-isolation).
3. A client that works outside a development machine.
4. Dependency upgrades.
5. Unfinished features: finish them or remove them.
6. Docker and deployment.
7. Tests.

## Planned features

None of these has code on the server side: there is no model, no route and no test for them.

| Feature | Idea | In the code today |
|---|---|---|
| **Agenda** | An agenda for the flat. Not specified further | A placeholder page, `client/app/agenda/page.tsx`. It shows the word "agenda" |
| **Messages** | Messages between flatmates | A placeholder page, `client/app/messages/page.tsx`. It shows the word "messages" and a greeting with the username |
| **Shared documents** | Documents shared in the flat. Not specified further | Nothing |
| **Version for owners** | Rent, contracts and reminders, for the owner of a flat | Nothing |

The two placeholder pages still exist at `/agenda` and `/messages`, but they are out of the
navigation menus since [issue #108](https://github.com/elsacatoire/Gobiloc/issues/108). To
bring one back when it is built, add its entry to `menuItems` in
`client/app/components/customsComponents/layout/Navbar.tsx` and `NavbarHeaderDesktop.tsx`.

The planned features have no specification yet. The one-line ideas above come from the
feature list of the root [README](../README.md); nothing more is decided.
