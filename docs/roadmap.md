# Roadmap

What Gobiloc does today, what is planned, and where the work is tracked.

All the work is followed in one place: the
[tracking issue #114](https://github.com/elsacatoire/Gobiloc/issues/114).

## What exists today

The one table of features, with the state of each, is in the root
[README](../README.md#what-works-what-is-planned). This page details what is planned.

The repair of the existing application came first: the
[first audit](audit/2026-12-security-and-upgrade.md) of December 2026 and its
[plan](audit/2026-12-security-and-upgrade-plan.md) in 33 tickets. 31 are done. Two remain,
both about Docker and deployment:
[#110](https://github.com/elsacatoire/Gobiloc/issues/110) (Docker setup) and
[#111](https://github.com/elsacatoire/Gobiloc/issues/111) (production images and a host). The
application is not deployed: [deployment.md](deployment.md#before-going-live) lists what is
left before going live.

## Planned features

None of these has code on the server side: there is no model, no route and no test for them.

| Feature | Idea | In the code today |
|---|---|---|
| **Agenda** | An agenda for the flat. Not specified further | A placeholder page, `client/app/agenda/page.tsx`. It shows one word |
| **Messages** | Messages between flatmates | A placeholder page, `client/app/messages/page.tsx`. It shows one word and a greeting with the username |
| **Shared documents** | Documents shared in the flat. Not specified further | Nothing |
| **Version for owners** | Rent, contracts and reminders, for the owner of a flat | Nothing |

The two placeholder pages still exist at `/agenda` and `/messages`, but they are out of the
navigation menus since [issue #108](https://github.com/elsacatoire/Gobiloc/issues/108). To
bring one back when it is built, add its entry to `menuItems` in
`client/app/components/customsComponents/layout/Navbar.tsx` and `NavbarHeaderDesktop.tsx`.

The planned features have no specification yet. The one-line ideas above come from the
feature list of the root [README](../README.md); nothing more is decided.
