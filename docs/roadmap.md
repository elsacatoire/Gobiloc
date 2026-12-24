# Roadmap

What Gobiloc does today, what is planned, and where the work is tracked.

All the work is followed in one place: the
[tracking issue #114](https://github.com/elsacatoire/Gobiloc/issues/114).

## What exists today

| Feature | State |
|---|---|
| Sign up, log in (JWT) | Works |
| Flat: join with an invitation code, list of flatmates | Works. The API can create a flat; the client has no screen for it |
| Checklists and tasks | Works |
| Budget: expenses and balance between flatmates | Works. A budget must first be created in the admin site or through the API |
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

The two placeholder pages are reachable: "Agenda" and "Bulles" (the label of the messages
page) are entries of the navigation menus, in
`client/app/components/customsComponents/layout/Navbar.tsx` and `NavbarHeaderDesktop.tsx`.
Ticket T28 of the plan
([issue #108](https://github.com/elsacatoire/Gobiloc/issues/108)) takes them out of the menu
until the features exist.

The planned features have no specification yet. The one-line ideas above come from the
feature list of the root [README](../README.md); nothing more is decided.
