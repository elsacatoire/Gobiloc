# Decisions

What was decided for the product, what waits for an answer, and what is put off on purpose. The one
place to look before asking a question again.

One line per subject, with the date and a link to the reasons. A line that waits says **what the app
does meanwhile**, so that nothing is blocked by silence.

## Waiting for an answer

| Subject | Asked on | Waits for | Meanwhile |
|---|---|---|---|
| Accounts on Render and Neon, their access in Bitwarden | 2026-12-30 | The product owner creates them | The app is not online |
| The address the app will keep ([installable app](design/installable-app.md)) | 2026-12-28 | The accounts above | Do not install it from a temporary address |
| The icon: the letter "G" in a large size (1024 × 1024), and the yellow behind it | 2026-12-28 | The product owner looks for the file | The small picture, on yellow |
| Notifications: which ones are worth it, at what cost ([#250](https://github.com/elsacatoire/Gobiloc/pull/250)) | 2026-12-28 | The product owner thinks about it: a feature of its own | None |
| A red "delete" button, or the dark one ([theme](theme.md#decision-the-destructive-button-stays-dark)) | 2026-12-27 | The product owner | Dark |
| A try on a real iPhone and a real Android phone ([#256](https://github.com/elsacatoire/Gobiloc/issues/256)) | 2026-12-28 | The app being online | Tried in browsers only |
| What to build next, and in which order ([roadmap](roadmap.md#questions-for-the-product-owner)) | 2026-12-31 | The product owner | The shares of the expenses, already decided |
| The app for landlords: what for, for whom ([study](design/landlord-app.md#questions-for-the-product-owner)) | 2026-12-31 | The product owner | Nothing is built |

Smaller questions stay in the notes of each feature, with a choice already in force:
[additional budgets](design/additional-budgets.md#questions-for-the-product-owner) (7),
[documents](design/flat-documents.md#open-questions-for-the-product-owner) (7),
[creating a flat](design/flat-setup.md#open-questions-for-the-product-owner) (7),
[suggestions](design/profile-suggestions.md#open-questions-for-the-product-owner) (3).

## Not now

Put off on purpose. Each says what would bring it back.

| Subject | Decided on | Why | Comes back when |
|---|---|---|---|
| "Show more" on the expenses ([pagination](design/pagination.md)) | 2026-12-30 | Nobody has 500 expenses | The list gets slow or long |
| Closing a period ("all is settled until June") | 2026-12-30 | The repayments may be enough | Flats ask for it once they use them |
| Being in two flats at once ([study](design/leaving-a-flat.md#two-flats-at-once)) | 2026-12-31 | Nobody asks for it, and it touches the whole app | Someone needs it |
| Limiting who can delete an expense ([#263](https://github.com/elsacatoire/Gobiloc/pull/263)) | 2026-12-29 | Anyone in the flat can. An idea to weigh first: tell the person who paid, inside the app | The notifications are decided |

## Decided

The latest first.

| Date | Decision | Where |
|---|---|---|
| 2026-12-31 | In the dark theme, the header is a less bright yellow, and the full logo is cut out of its white background | [dark theme](theme.md#dark-theme) |
| 2026-12-31 | Each expense says who shares it, so that a departure or an arrival does not change the past. Done in [#309](https://github.com/elsacatoire/Gobiloc/issues/309); what someone who left owes stays until it is settled, [#310](https://github.com/elsacatoire/Gobiloc/issues/310) | [study](design/leaving-a-flat.md#what-to-do-about-the-money) |
| 2026-12-31 | Someone who leaves with a debt is warned, not blocked. Done in [#311](https://github.com/elsacatoire/Gobiloc/issues/311) | [study](design/leaving-a-flat.md#what-to-do-about-the-departure) |
| 2026-12-31 | Someone who left is shown as "Carol (ex-colocataire)", on the expenses and the documents, as long as the account exists. Done in [#311](https://github.com/elsacatoire/Gobiloc/issues/311) | [study](design/leaving-a-flat.md#what-to-do-about-the-departure) |
| 2026-12-30 | The titles "Listes" and "Budget" show on a computer too | [#289](https://github.com/elsacatoire/Gobiloc/pull/289) |
| 2026-12-30 | Django stays, hosted on Render, with the database on Neon | [deployment](deployment.md#on-render) |
| 2026-12-30 | There is a dark theme, which follows the device unless one is chosen | [#230](https://github.com/elsacatoire/Gobiloc/issues/230) |
| 2026-12-30 | Anyone in the flat can record a repayment | [#277](https://github.com/elsacatoire/Gobiloc/issues/277) |
| 2026-12-30 | The types of lists are a fixed list in the code | [#217](https://github.com/elsacatoire/Gobiloc/issues/217) |
| 2026-12-30 | The budget page moves from `/expense` to `/budget`; the old address redirects | [#299](https://github.com/elsacatoire/Gobiloc/pull/299) |
| 2026-12-30 | The first Docker files are deleted | [#110](https://github.com/elsacatoire/Gobiloc/issues/110) |
| 2026-12-29 | Names in the code follow the product, not the technique | [#224](https://github.com/elsacatoire/Gobiloc/issues/224) |
| 2026-12-29 | Changing the password logs the other devices out | [#273](https://github.com/elsacatoire/Gobiloc/pull/273) |
| 2026-12-29 | Every choice is explained with the rule behind it | [#284](https://github.com/elsacatoire/Gobiloc/pull/284) |
| 2026-12-27 | One budget has one currency, locked by its first expense. European currencies, US and Canadian dollars | [#195](https://github.com/elsacatoire/Gobiloc/pull/195) |
| 2026-12-27 | A flat can open other budgets. The main one is never deleted | [#195](https://github.com/elsacatoire/Gobiloc/pull/195), [additional budgets](design/additional-budgets.md) |
| 2026-12-27 | Gender and pronouns are free text; diets and allergies are lists, with a box to suggest a missing one | [#196](https://github.com/elsacatoire/Gobiloc/pull/196) |
| 2026-12-27 | An absence ends by itself after its date | [#196](https://github.com/elsacatoire/Gobiloc/pull/196) |
| 2026-12-27 | A settings cookie is written only when the user chooses. A save that fails is never silent | [#194](https://github.com/elsacatoire/Gobiloc/pull/194) |
| 2026-12-27 | The settings are offered at registration, optional, in a part that opens | [#194](https://github.com/elsacatoire/Gobiloc/pull/194) |
| 2026-12-27 | Writing is standard by default, inclusive when chosen | [inclusive writing](design/inclusive-writing.md#5-the-default-style) |

## Keeping this page

- An answer from the product owner, on GitHub or on Discord, moves its line in the pull request that
  acts on it, or in one of its own when nothing else changes. "Later" and "no" are answers too: they
  go in "Not now", with their reason.
- A question asked in a pull request gets a line in "Waiting" if it is still open when the pull
  request is merged.
- A decision that changes keeps its old line, struck through, and the new one says what it replaces:
  why we once thought otherwise is worth knowing.
- The reasons stay where they were written (a design note, a pull request). This page points to them.
