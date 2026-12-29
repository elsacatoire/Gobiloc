# Design: one form to set up a flat and its flatmates

Issue [#200](https://github.com/elsacatoire/Gobiloc/issues/200). The app works once a flat
exists and its flatmates are in it, but getting a group there takes several steps that only
one person understands. The goal: a group enters Gobiloc through **one simple form**, where a
user creates the flat and brings in its flatmates.

## The flow before

1. Everyone creates an account. A new account has no flat: its home page shows two cards,
   "Create a flat share" (`CreateFlatCard`: name, description, currency of the budget) and
   "Join a flat share" (`JoinFlatCard`: a field for an invitation code).
2. One person creates the flat (`POST flat/`) and lands on the home page of the flat.
3. That person finds "Invite someone to join" at the bottom of the home page (`InviteCode`),
   which creates an invitation (`POST flat/{id}/create-invite/`) and shows a 20-character
   code, to copy.
4. They send the code by their own means. Each flatmate types it in "Join a flat share"
   (`POST accept-invite/`).

How an invitation works on the server (`invitation_view.py`), unchanged here: a random code
of 20 URL-safe characters, valid 7 days, usable by any number of people until then, created by
any member of the flat. Whoever has the code and no flat can join; joining is rate limited.
There is no list of the invitations of a flat, and the server sends no e-mail.

What costs the most: step 3 is a separate, easy-to-miss action after the flat is created, and
step 4 asks each flatmate to copy a code into the right field of the right page.

## The flow now

**One form, on the home page of a user without a flat**, in place of the creation card (it is
the same card, extended: there is one way to create a flat, not two).

1. The details of the flat, as before: name, description, currency of the budget.
2. **"Your flatmates (optional)"**: one line per person to invite, with a first name or a
   username. "Add a person" adds a line and puts the cursor in it; each line has a delete
   button; ten lines at most; an empty line is ignored.
3. "Create the flat share" creates the flat (`POST flat/`), then **one invitation per person
   named** (`POST flat/{id}/create-invite/many/`, one call for all of them).
4. The home page of the new flat opens with a **result panel** on top: "The flat share … has
   been created", and for each person their **invitation link**, a button that copies it, and
   the code. The panel says that a link is valid 7 days, that whoever has it can join, and that
   the links are not shown again once the panel is closed.
5. The user sends each link by their own means (a message, an e-mail).
6. A flatmate opens their link, **`/join#<code>`**. Without an account they are offered
   "Create an account" or "Log in"; either way they arrive on their home page, where the
   "Join a flat share" card comes first with the code already filled in. They press "Join the
   flat share". Someone who is logged in and has no flat goes straight to that card.

A person named in the form is **never added to the flat by the form**. They join when they
press the button themselves.

### Partial failure

The flat and the invitations are two calls, on purpose (see "Why two calls"). When the flat is
created and the invitations fail, the flat is kept and the result panel says so: how many
invitations could not be created, which person each one was for, and a "Try again" button on each
line. When the flat itself is refused, nothing else is attempted and the form
keeps what was typed.

## The privacy choice: no search for users

The issue says the creator adds "users that will find them on the app". Read literally, that
is a search over the accounts, and a search over accounts tells anyone who is registered:
type an e-mail address or a name, see whether Gobiloc knows it. This design has **no search
and no lookup of any kind**, and the reasons are worth keeping:

- **A free search (by name, by username) lists the accounts.** Refused.
- **Adding by exact e-mail** looks safer, since the answer can be the same whether or not the
  account exists ("an invitation was sent"). It was not chosen, for three reasons. Gobiloc
  sends no e-mail, so an invitation "by e-mail" would only be a line waiting in the app for an
  account with that address. Registration does not verify the address, so whoever registers
  first with a flatmate's address would be offered the flat: the address would become the
  key, and it is not a secret. And the address of a person who has no account would be stored
  without them knowing. It becomes a good option the day Gobiloc sends e-mails and verifies
  addresses (open question 2).
- **The invitation code already is the right tool.** It is a secret the creator hands to the
  people they choose, through a channel they already trust. It reveals nothing about who has
  an account, it works the same for a person with or without one, and the person accepts
  themselves.

So "people who already have an account" and "people who get an invitation" are **one path**:
both receive a link; the one with an account logs in, the other registers; both then accept.

Other choices that follow from it:

- **The names typed in the form never leave the browser.** They are labels for the creator
  ("this link is for Léa"), kept in the memory of the page until the result panel is closed.
  The server stores nothing about a person who has not joined.
- **The code is in the fragment of the link** (`/join#<code>`, not `?code=`). A browser does
  not send the fragment to the server (so it is in no access log) nor to another site in the
  `Referer` header. The `/join` page removes it from the address bar at once and keeps the
  code in `sessionStorage`, for that tab only, until the person has joined.
- **`/join` never joins by itself**, not even for a logged-in user: a link opened by mistake,
  or sent by someone else, must not move a person into a flat.

## Why two calls

The form calls `POST flat/`, then `POST flat/{id}/create-invite/many/`, which creates all the
invitations or none ([#261](https://github.com/elsacatoire/Gobiloc/issues/261); at first the form
made one call per person). One route that creates the flat and its invitations in one transaction
would make the two steps atomic, but missing invitations are harmless and easy to redo (unlike a
missing budget), and the client must handle their failure anyway (the "Try again" button, the
existing "Invite someone to join").

The client calls the second route with the id the creation answered, because the session only
learns its flat afterwards (`createFlatInvites(flatId, count)`); the server checks membership from the
database, not from the token.

## What it does not do

- No e-mail or message sent by Gobiloc: the user sends the links.
- No list of pending invitations, no way to cancel one, no "who has joined with which link".
- An invitation is not tied to the person it was made for: like every invitation today, a
  link works for whoever has it, any number of times, for 7 days. One link per person is a
  convenience (a name next to each link, a failure reported per person), not a restriction.
- The links are shown once. After the panel is closed, a new invitation is made with "Invite
  someone to join".

## Accessibility

The lines are a `fieldset` with a legend and a description; each field and each delete button
is named with its line number; adding a line moves the focus to it, deleting one moves it to
"Add a person"; the result panel takes the focus when it appears, a failure is an `alert`,
and everything works with the keyboard. The form is one column on a phone.

## Tests

- Jest: the form (`CreateFlatCard.test.tsx`: lines, one invitation per person, partial
  failure, refused flat), the result panel (`FlatSetupResultCard.test.tsx`), the `/join` page
  and the filled-in card (`JoinPage.test.tsx`), the link helpers (`invitation.test.ts`), the
  service (`flatInviteService.test.ts`).
- End to end: `e2e/tests/flat-setup.spec.ts`, one journey: a form with two people, two
  links, a second browser that opens a link, registers, accepts, and is seen by the first.
  CI runs it with the smoke test, in the `docker` job.
- No server test was added: no server code changed. The routes used are covered by
  `tests/flat_share/` and `tests/invitation/`.

## Open questions for the product owner

1. **One-time, personal invitations.** Should an invitation made for one person work once
   only, carry the name typed, and show in a list of "pending invitations" that a flatmate
   can cancel? It changes what an invitation is today (reusable for 7 days) and needs a model
   change; the form is ready for it (one invitation per person already).
2. **Invitations by e-mail.** Wanted, once Gobiloc can send e-mails and verify addresses?
   Until then the user sends the links.
3. **Showing the links again.** They are shown once. Is that enough, or should the flat keep
   its pending invitations visible (it goes with question 1)?
4. **What the person who opens a link sees.** Today: "you have received an invitation",
   without the name of the flat or of who invited, because showing them would tell anyone who
   holds a code which flat it opens. Should the page name the flat?
5. **Ten people at most** in the form. Enough?
6. **Where else to offer it.** The form is on the home page of a user without a flat. Should
   the registration page lead to it more directly (a "Create my flat share" step right after
   the account is created), or the landing page mention it?
7. **The existing "Invite someone to join" button** still gives a bare code. Should it give
   an invitation link too, so that there is one way to invite?
