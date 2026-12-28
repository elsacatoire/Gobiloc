# Audit: what React renders again

Answer to [issue #251](https://github.com/elsacatoire/Gobiloc/issues/251): where can memoization
improve the interface, with the best use of React 19? The audit describes the client once the
pages share one cache ([2026-12-api-calls.md](2026-12-api-calls.md)); what it proposes is built in
the same pull request.

**Short answer.** The [React Compiler](https://react.dev/learn/react-compiler/introduction) is on:
it memoizes components and hooks when the client is built. No `useMemo`, `useCallback` or
`React.memo` is written by hand. The one there was, on the list of expenses, is gone.

## Measured

Components rendered for one action, in Chromium, on a production build, with a budget of 60
expenses and a checklist of 40 tasks.

| Action | Before | Compiler | Compiler, and rows as components |
|---|---|---|---|
| Type 10 letters in a new task | 6280 | 80 | 80 |
| Check one task of 40 | 640 | 539 | 69 |
| Type 10 letters in the profile | 2740 | 2320 | 680 |
| Add an expense to 60 | 648 | 648 | 162 |
| Type 10 letters in a new expense | 100 | 40 | 40 |
| Open the form of a new budget | 9 | 9 | 8 |

**What a person feels: little today.** On a processor slowed four times, the worst case (10 letters
in a new task) went from 48 to 12 ms of script in all. The gain is mostly in what will not
happen: a page that gets slow because its lists got long.

The price: 3 to 6 kB more JavaScript, compressed, on the first load of a page.

## What was found

| # | Finding | What was done |
|---|---|---|
| 1 | A letter typed in a form rendered the whole page, tables included | The compiler |
| 2 | The compiler skips, without a word, a component written in a way it does not support yet: 10 components had a `finally`, a condition inside a `try`, or a computed key | Rewritten. The ESLint rule `react-hooks/todo` now reports most of these cases |
| 3 | A list rendered all its rows when one changed | `TaskRow` and `ExpenseRow` are components of their own |

One component is still skipped, on purpose: `AuthProvider` turns off a rule of the hooks for the
effect that restores the session once. It renders at login and logout, no more.

## Left out

- **`useOptimistic`** (React 19) would check a task at once, before the API answers. It changes
  what the user sees when the call fails: to be decided on its own.
- **The list of expenses is on the page twice**, one for phones and one for computers, one of
  them hidden. One list placed by CSS would halve its rows.
