# Evaluation: should the API answer in pages?

Answer to [issue #272](https://github.com/elsacatoire/Gobiloc/issues/272): should some or all of
the routes be paginated? If yes, what changes in the interface and the tests, and is it our own
code or a dependency?

**Short answer: no, not now.** The API answers years of expenses in a few milliseconds. What
gets slow first is the browser, which draws every expense, twice. Showing the last 50 with a
"Show more" button fixes that in the client alone. If pages are needed one day, it will be for
the expenses only, and with no new dependency.

Code references are to `main` at `39a8460`. The web pages were read on 2026-12-29.

## What the API sends today

Every list route answers everything it has. How far each can grow:

| Route | What it holds | Grows without end? |
|---|---|---|
| `GET flat/{id}/budget/` | The budgets, **each with all its expenses** | **Yes**: nobody deletes old expenses, they make the balance |
| `GET flat/{id}/todo/` | The checklists, each with its tasks | Slowly: done lists get deleted |
| `GET flat/{id}/document/` | Links to documents | No: a few dozen |
| `GET flat/{id}/` | The flat and its members | No |
| `GET user/` | The logged-in user | No |

## Measures

Made on a Mac with a local PostgreSQL, one budget, random texts and amounts. A flat of four that
adds two expenses each per week makes about 400 a year: that rate is an assumption, there is no
real use to measure yet.

**The API** (`GET flat/{id}/budget/`; the time is the one spent in Django and the database):

| Expenses | About | Time | Size | Size, compressed |
|---|---|---|---|---|
| 50 | 6 weeks | 2 ms | 7 kB | 1 kB |
| 500 | 1 year | 6 ms | 67 kB | 9 kB |
| 1500 | 4 years | 16 ms | 199 kB | 26 kB |
| 5000 | 12 years | 58 ms | 664 kB | 86 kB |

Always 5 queries, whatever the number. For comparison, 50 checklists of 40 tasks take 12 ms and
153 kB. A small server will be slower than this Mac, by a factor we cannot know before the app is
online.

**The browser** (the budget page, opened from the home page in Chromium, processor slowed 4 times
to stand for a phone):

| Expenses | Page shown after | Elements in the page |
|---|---|---|
| 50 | 0.1 s | 1,700 |
| 500 | 0.4 s | 15,200 |
| 1500 | 0.9 s | 45,200 |
| 5000 | 2.5 s | 150,200 |

An expense makes 30 elements because the list is built twice, one for phones and one for wide
screens, and one of the two is hidden (`client/app/expense/page.tsx`).

## Why pages would cost more here than elsewhere

The budget page does not only list the expenses, it **counts on all of them**: the total, the
balance of each flatmate, who owes whom, and the totals per month
([#267](https://github.com/elsacatoire/Gobiloc/pull/267)). With pages, the client would no longer
have what it needs, so:

- the API would have to compute the total, the balances and the months. What each flatmate paid
  exists already (`users_with_expenses/`), the rest does not;
- adding or deleting an expense would need a second call to refresh those numbers, where the
  page updates itself today. That gives back a part of what #252 saved.

The checklists have the same problem on a smaller scale: the number of tasks left needs all the
tasks.

## What to do instead

1. **Show the last 50 expenses, with a "Show more" button, and build the list once.** The data is
   already there: no call, no change in the API. The page should then stay close to the first line
   of the table, whatever the number. Small: one component and its tests.
2. **Check that the answers are compressed once online.** They shrink 7 to 8 times. Django does
   not do it today. Render lists Brotli compression among the features of its web services [1],
   without saying if it covers the answers of an API. One request to the real address will tell;
   if it does not, `GZipMiddleware` is one line in the settings [2].

## If pages are needed one day

**When**: `GET flat/{id}/budget/` takes more than about half a second on the real server, or a
budget goes over 5000 expenses.

**Which routes**: the expenses only, on a route of their own (`GET …/budget/{id}/expense/`),
separate from the budget and its totals. A document or a checklist does not need it.

**Our own code or a dependency**: neither. Both sides already have the tool.

| Side | Tool | Already installed? |
|---|---|---|
| Server | `CursorPagination` of Django REST framework: the next page starts after the last expense seen, so an expense added meanwhile is neither repeated nor skipped [3] | Yes |
| Client | `useInfiniteQuery` of TanStack Query: keeps the pages read, asks for the next one | Yes |

**The interface**: "Show more" at the end of the list, the same button as in step 1. Numbered pages
suit a list one searches, not one that is read from the most recent.

**The tests**:

- server: the order, the last page, an expense added between two pages, and someone of another
  flat, on the new route; the totals computed by the API;
- client: the tests of the budget page give a list today, they would give pages; the update after
  an addition or a deletion is written again;
- the access probe (`make -C server probe`) learns the new route.

**Size**: medium, on both sides. The totals are the larger part, not the pages.

## For the product owner

1. Do we do step 1 ("Show more" on the expenses)? It is not urgent: nobody has 500 expenses yet.
2. A related question, more useful than pages for a long life: can a flat **close a period**
   ("everything is settled until June"), so that old expenses are put away? It would limit the list
   for good, and goes with the "Mark as paid" button asked in #267.

## Sources

1. Render, [Web services](https://render.com/docs/web-services)
2. Django, [GZipMiddleware](https://docs.djangoproject.com/en/5.2/ref/middleware/), with the
   protection against the BREACH attack
3. Django REST framework, [Pagination](https://www.django-rest-framework.org/api-guide/pagination/)
