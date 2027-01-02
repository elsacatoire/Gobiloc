# Study: when someone leaves the flat

Asked for by the product owner about the repayments (#277): what a departure changes for each
feature, what is kept, what happens to the account, and whether someone can be in two flats.

**Short answer.** Lists, documents and the profile are fine. **The budget is wrong**: when someone
leaves or joins, the app shares all the past expenses again between the people who are there today,
so the others owe a wrong amount. The fix is to write, with each expense, who shares it. It is easy
now, while there is no real data, and hard once the app is online. Two flats at once can wait.

**Since then.** The product owner said yes to the four questions on 2026-12-31. The three tickets are done: an expense says who shares it
([#309](https://github.com/elsacatoire/Gobiloc/issues/309)), the balance of someone who left stays
until it is settled ([#310](https://github.com/elsacatoire/Gobiloc/issues/310)), and the question asked
before leaving shows what is owed ([#311](https://github.com/elsacatoire/Gobiloc/issues/311)). What follows describes the app before them.

Read at `main@3b1b7a7`, with the repayments of #300. Web pages read on 2026-12-30.

## The problem, with numbers

Worked out with the code of the app. Alice pays 90 € for Alice, Bob and Carol: 30 € each.

| What happens | What the app says | What is true |
|---|---|---|
| All three are here | Bob and Carol owe 30 € each | The same |
| Carol gives her 30 € back, then leaves | **Bob owes 45 €** | Bob owes 30 € |
| Carol leaves without paying | Bob owes 45 €; Carol, nothing | Bob owes 30 €, Carol 30 € |
| Carol had also paid 60 €, then leaves | Bob owes Alice 45 € | Bob owes 50 €: 40 to Alice, 10 to Carol |
| Dave joins later | Dave owes 22.50 € for expenses made before he came | Dave owes nothing |

Two rules cause it (`client/utils/balance.ts`): only the people who are here today count, and each
total is shared equally between them. They are right as long as nobody moves.

## What happens today, feature by feature

| Feature | When someone leaves | When they delete their account | Fine? |
|---|---|---|---|
| Lists and tasks | Nothing changes: they have no author | The same | Yes |
| Expenses | Stay, with the name. Not counted any more | Stay, as "Ex-colocataire" | **No**, see above |
| Repayments (#300) | Stay, with the name. Not counted any more | Stay, as "Ex-colocataire" | **No**, the same |
| Documents | Stay. The name of who added them is hidden | Stay, without a name | Yes, but not like the expenses, where the name shows |
| Invitations they sent | Deleted at once: the code lets nobody in | Deleted | Yes |
| Their profile (diet, allergies, status) | The flatmates no longer see it | Deleted | Yes |
| Their access | Ends at once, and the browser forgets the data of the flat | Ends | Yes |
| Coming back later | With an invitation; their old expenses count again | With a new account, not linked to the old one | Yes |
| The last person leaves | The flat is deleted with everything in it; the question says so | The same | Yes |
| Someone new | Sees everything from before: lists, expenses, documents | | To know |

Someone who leaves is never told that money is still owed, on either side.

## What the others do

- **Splitwise** does not let a group remove someone whose balance is not zero: it must be
  [settled first](https://kb.splitwise.com/groups/how-do-i-remove-a-person-from-a-group), or the
  person taken out of each expense.
- **Tricount** hides the button as long as the person is
  [named in an open expense](https://help.tricount.com/articles/how-can-i-manage-my-tricounts-and-expenses).

So it is common to settle first. But both are about removing someone else, and a flat is more than a
budget: **someone who moves out must be able to leave**, even if a flatmate does not agree on 12 €.

## What the law asks

A reading by a developer, not legal advice.

- Someone can ask for their data to be erased when it is
  [no longer needed](https://gdpr-info.eu/art-17-gdpr/). So a debt must not block the deletion of an
  account.
- Data must be [limited to what is needed](https://gdpr-info.eu/art-5-gdpr/). The others still need
  the amount and the date to settle. They do not need the e-mail, the avatar or the profile.
- Removing the name [is not enough to make data anonymous](https://www.cnil.fr/fr/technologies/lanonymisation-de-donnees-personnelles),
  says the CNIL: in a flat of three, everyone knows who "Ex-colocataire" is, and a description can
  hold a name. The privacy policy says that these amounts stay. That is honest, and it must stay
  true.

## What to do about the money

| Option | A departure | An arrival | Cost |
|---|---|---|---|
| A. Change nothing | Wrong | Wrong | None |
| B. Count everyone who ever paid something | Right for those who paid, wrong for those who never did | Wrong | Small |
| C. Keep the dates of each stay, and share an expense between those present on its date | Right | Right, unless an expense is entered late | Medium |
| **D. Write with each expense who shares it** | Right | Right | Medium |

**D is my recommendation.** An expense says what happened: Alice paid 90 € for these three people.
That does not change when someone moves. It is a common rule of data modelling: keep the fact, not
something to work out again later from data that moves.

- When an expense is added, everyone present is ticked. Nothing more to do in the usual case.
- Later, and without another change of the database, it allows "not for Bob, he was away".
- **Now is the time**: the expenses that exist do not say who shared them. With no real user yet,
  nothing is lost. Once online, we would have to guess.
- Its limit: a table more, with one row per person and per expense.

## What to do about the departure

1. **Say what is owed before leaving.** The question "Quitter la colocation ?" shows the balance of
   each budget: "Tu dois encore 30,00 € à Alice".
2. **Warn, do not block.** The person can settle first, or leave anyway.
3. **Keep the balance after the departure.** The line stays, "Carol (ex-colocataire) doit 30,00 € à
   Alice", until someone records the repayment.
4. **When an account is deleted**, the same line stays, without the name. Two deleted accounts must
   not be mixed up: "Ex-colocataire 1", "Ex-colocataire 2".
5. **One rule for the name of someone who left**: shown on the expenses, hidden on the documents
   today. I suggest shown in both, followed by "(ex-colocataire)".

## Two flats at once

Someone could want it: shared custody, a second home, or a month between two flats. Today a person
has one flat (`User.flat_share`), and the whole app relies on it: 67 lines in 25 files of the
server, 23 lines in 18 files of the client.

It would need a table of stays (who, which flat, from when, until when), a way to switch from one
flat to the other on every page, and a second look at the access check, which is the most sensitive
rule of the app. The profile raises a question too: hide your diet from one flat, and not from the
other?

**I advise to wait** until someone asks for it. It is common to build a feature when it is needed
rather than in case it is. Option D does not get in the way: an expense names people, not a flat.
Meanwhile, someone can already leave one flat and join another, and come back.

## Questions for the product owner

1. **Shares**: do we write with each expense who shares it (D)? I advise yes, before going online.
2. **Leaving with a debt**: warn and let the person go, or block until it is settled? I advise to
   warn.
3. **The name of someone who left**: shown as "Carol (ex-colocataire)" on expenses and documents, as
   long as the account exists? I advise yes.
4. **Two flats at once**: later? I advise yes, later.

## If the answer is yes: three tickets

| # | What | Depends on |
|---|---|---|
| 1 | An expense says who shares it: API, balances, and the expenses that exist shared between the members of today | #300 |
| 2 | The balance of someone who left stays until it is settled | 1 |
| 3 | The question before leaving shows what is owed, and the names follow one rule | 2 |

Until then, the page is right for a flat whose members do not change.
