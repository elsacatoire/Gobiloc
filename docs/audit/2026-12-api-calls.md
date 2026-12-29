# Audit: the calls the client makes to the API

Answer to [issue #252](https://github.com/elsacatoire/Gobiloc/issues/252): which calls does the
client make, which are not needed, and would shared data help? The audit describes `main` at
`bfeb623`; what it proposes is built in the same pull request, except the last section.

**Short answer.** The same visit made 22 calls and now makes 10. Most of the calls read again
what another page had just read. The pages now share one cache, in memory, with
[TanStack Query](https://tanstack.com/query/latest).

## Measured

A production build in Chromium, with the demo data. Each line is one action of the visit, in
this order; the preflight requests of the browser (`OPTIONS`) are not counted.

| Action | Before | After |
|---|---|---|
| Log in, home page | 4 | 4 |
| Open the lists | 1 | 0 |
| Open one list | 1 | 0 |
| Check a task | 1 | 1 |
| Back to the lists | 1 | 0 |
| Open the budget | 2 | 1 |
| Add an expense | 2 | 1 |
| Back to the home page | 2 | 0 |
| Open the documents | 1 | 1 |
| Open the profile | 2 | 0 |
| Save the name and the avatar | 3 | 1 |
| Back to the home page | 2 | 1 |
| **Total** | **22** | **10** |

The visit is quick, so nothing it read had time to get old. A slower one reads some data again
(see "How fresh the data is").

The price: 9 to 12 kB more JavaScript, compressed, on the first load of a page (`/login` 217 →
226 kB, `/list` 261 → 273 kB). The browser keeps it for the next pages.

## What was found

| # | Finding | What was done |
|---|---|---|
| 1 | Every page read everything when it opened, even what the page before had read: the checklists (home, `/list`), the flat (home, a flatmate, the profile), the account (login, the profile) | One cache shared by the pages |
| 2 | `/list` receives every checklist **with its tasks**, then the page of one checklist asked for the same data again | That page reads the checklist from the list of checklists |
| 3 | Saving the name or the avatar made three calls: the `PATCH`, whose answer is the new account, then the account twice | The answer of the `PATCH` is used |
| 4 | The balance was asked again after each expense, though the page has the expenses and the flat has the members | The balance is computed in `client/utils/balance.ts`, with the rule of the API |
| 5 | After creating or leaving a flat, the account was read to learn a flat id that was already known | The session takes the id |
| 6 | The home page waited for the checklists before it asked for the flat | Both are asked at the same time |
| 7 | On the server, `GET /todo/` made one database query per checklist to read its tasks | One query for all the tasks |

Two defects went away with them: a checked task changed place at the next read (tasks had no
order), and cancelling the renaming of a checklist left the typed name on the page.

## Why a library, and this one

| Option | For | Against |
|---|---|---|
| A React context that holds the data | No dependency | Loading, errors, age of the data and simultaneous calls are ours to write; every change renders every reader |
| A store (Redux, Zustand) | Known | Made for the state of the interface; reading from an API is still ours to write |
| SWR | Small | Setting how long data stays fresh is indirect |
| **TanStack Query** | Made for this: cache, age, one call when two components ask for the same thing, read again when the user comes back | 9 to 12 kB |

It replaces our own hook, `useLoad`: one thing less that only this project knows.

## How fresh the data is

- **For 30 seconds** (`FRESH_FOR_MS`, `client/api/queryClient.ts`), data is shown without a
  call.
- **After that**, it is shown at once, and read again behind it when a page opens **or when the
  user comes back to the app**. The second is new: before, a list left open stayed old until the
  page was reloaded. It adds a call that did not exist, and shows what the flatmates changed.
  It is also what an installed app needs
  ([#256](https://github.com/elsacatoire/Gobiloc/issues/256)).
- Nothing is read on a timer: an app nobody looks at lets the API sleep.
- The cache lives in the memory of the tab, never on the device. It is emptied at login and at
  logout, and the data of a flat is removed when the user leaves it.

So a change made by a flatmate can take 30 seconds to show for someone who goes from page to
page. Before, each page change showed it.

## The routes added since

Two calls were made once per item; each has now one route, all or nothing
([#261](https://github.com/elsacatoire/Gobiloc/issues/261)):

| Action | Before | Now |
|---|---|---|
| "Delete all" on a checklist of 20 tasks | 20 calls; if one failed, the others were gone | 1, `task/delete-many/` |
| A new flat with 3 people to invite | 3 calls | 1, `create-invite/many/` |

Joining a flat was followed by two reads, the account (to know which flat it is) and the flat.
`accept-invite/` now answers the flat, and both are gone
([#269](https://github.com/elsacatoire/Gobiloc/issues/269)).

The client no longer calls the two `users_with_expenses/` routes. They are kept: they are part of
the API and hold the rule of the balance on the server.
