# Design: additional budgets

Status: built, for issue [#205](https://github.com/elsacatoire/Gobiloc/issues/205). The
questions at the end are left to the product owner.

## The need

A flat had one budget in the client, with one currency, locked from its first expense
(#175, #195). A flat that needs another currency, or wants to keep some expenses apart
(a trip, works), had no way to open a second budget. The product owner asked for it in her
answers on #195: additional budgets that can be opened and deleted, and a main budget that
never can.

## What exists now

- **Main budget.** Every flat has one: the budget created with the flat ("Budget commun").
- **Additional budgets.** Any member of the flat opens one from the budget page, with a name
  and a currency of its own, and chooses which budget the page shows.
- **One currency per budget**, as before: changeable while the budget has no expense, locked
  from the first one. Expenses are entered in the currency of the budget they are in.
- **Everything is per budget**: the list of expenses, the total and the balance of the
  flatmates. Nothing adds amounts across budgets.
- **Deleting**: an additional budget that has no expense can be deleted, after a
  confirmation. The main budget cannot, and a budget that has expenses cannot either.

## Decisions

### 1. The main budget is the oldest budget of the flat, not a flag

The issue left this open ("the first one created, or a flag"). The main budget is the budget
of the flat with the lowest `id` (`Budget.is_main`, sent by the API as the read-only field
`is_main`).

- It needs no migration and no rule to keep true ("exactly one main budget per flat" would
  need a constraint and a repair for existing flats).
- It is stable: the main budget cannot be deleted, so the oldest budget of a flat is the same
  one for the life of the flat. Existing flats get the right answer without touching the data:
  their only budget is the main one.
- What it does not allow: choosing another budget as the main one. If that is wanted one day,
  a boolean column filled from this rule is an additive migration.

### 2. A budget that has expenses is not deleted

The issue left this open too ("what happens to the expenses of a deleted budget"). Until it
is decided, the safe side was taken: the API refuses to delete a budget that has at least one
expense (`budget_has_expenses`), and the client does not offer the button; it says how many
expenses the budget has instead. Deleting the budget would delete its expenses with it and
erase what the flatmates owe each other in it, with no way back.

The main budget answers `main_budget_not_deletable`, whatever it holds.

Consequence to know: the client has no way to delete an expense yet (the API has
`DELETE …/expense/{id}/`), so from the client, a budget that got an expense stays. See the
questions below.

### 3. The balance is per budget, in the API too

- New route `GET flat/{flat_id}/budget/{id}/users_with_expenses/`: what each member paid in
  that budget. The client uses it for the budget shown.
- The older `GET flat/{id}/users_with_expenses/` added the expenses of all the budgets of the
  flat, whatever their currency. It now counts the main budget only: the same answer as
  before for every flat that has one budget, and never a sum of two currencies. The client
  does not call it any more.
- The client computes the total of the expenses from the expenses of the budget shown.

There is no total "for the whole flat": it would need exchange rates, which Gobiloc does not
have.

### 4. Screen

On the budget page, a card above the rest: a list to choose the budget (each line has the
name and the currency, the main one is marked), a button to create a budget (name, currency),
and a button to delete the budget shown when it can be. Everything below (form, expenses,
total, balances, currency) is for the budget shown. Same layout on a phone: one column, the
card first.

The page opens on the main budget; the choice is not remembered between two visits.

### 5. Words

The lexicon says "Créer" / "Create" for making a thing, so the button reads "Créer un budget"
/ "Create a budget" (the issue says "open"). New entries: "budget principal" / "main budget",
"budget supplémentaire" / "additional budget".

## Not changed

- No migration: no column was added.
- Leaving a flat, deleting an account or the last member leaving behave as before (the flat
  goes with all its budgets when its last member leaves).
- The name of a budget cannot be changed from the client (the API allows it with `PATCH`).

## Questions for the product owner

1. **Expenses of a deleted budget.** Keep the rule "only an empty budget can be deleted"? The
   alternatives: delete the budget with its expenses after a confirmation that gives their
   number, or archive the budget (hidden, kept).
2. **Deleting an expense from the client.** It does not exist yet. With the rule above, a
   budget opened by mistake that got one expense cannot be removed from the client. A button
   to delete an expense would settle it (and would also unlock the currency again).
3. **Main budget = the first budget of the flat.** Is that the right meaning, or should the
   flat be able to choose which budget is the main one?
4. **Who can delete.** Any member of the flat can open and delete a budget, like every other
   action in a flat. Should it be limited (to the person who opened it, for example)?
5. **Limits.** Nothing limits the number of budgets of a flat, and two budgets can have the
   same name. Wanted?
6. **Remembering the budget shown.** The page opens on the main budget every time. Should it
   reopen the last one chosen?
7. **Renaming a budget** from the client, the main one included (it is named "Budget commun"
   in every language, since the name is stored).
