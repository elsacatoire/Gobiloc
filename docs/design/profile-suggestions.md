# Design: a suggestion box for the lists of the profile

Status: built, for issue [#206](https://github.com/elsacatoire/Gobiloc/issues/206). Two points
are left to the product owner: see "Open questions".

## The need

The profile offers closed lists (6 diets, the 14 food allergens of EU regulation 1169/2011) and,
for the two free texts, suggestions per language (5 genders, 5 pronouns, in a `datalist`). A
person who does not find their own has no way to ask for it. The product owner asked for a
suggestion box in her answers on #196.

## What it does

A card "Is a choice missing?" on the profile page, under "About me": the user picks a subject
(a diet, a food allergy, a gender, pronouns), writes one line, and sends it. They read a
confirmation, or a message that says what went wrong.

A suggestion is **a note for the maintainers**. It adds nothing to a list, changes no profile,
and is shown to no other user. Adding a diet or an allergen stays a code change (the choices of
`user_model.py`, the catalogs, a migration); adding a suggested gender or pronouns is a change
of the catalogs.

## Decisions

### 1. Suggestions land in a table, read in the Django admin

`POST /api/v1/profile-suggestion/` saves a `ProfileSuggestion` row. The maintainers read the
list at `/admin/api/profilesuggestion/`: filter by subject, language and "reviewed", search the
text, tick "reviewed" once they have decided, delete. Nothing can be added or rewritten there.

Rejected: creating a GitHub issue per suggestion. It needs a token kept on the server, and it
publishes a text written by a user on a public repository. A maintainer who keeps a suggestion
opens the issue by hand, in their own words. No e-mail is sent either.

### 2. A suggestion has no author

The row holds the subject, the text, the language of the interface, the date and the
"reviewed" flag. No user id, no flat, no address.

A suggestion often says something about its author: someone who asks for a gender or an
allergen is likely to ask for their own, and both are sensitive data (GDPR, article 9). Kept
without any link to an account, the text is an idea for a list, not a fact about a person. The
cost: a maintainer cannot answer the author, cannot see who sent an abusive text, and the row
is not deleted with the account (there is nothing to find it by).

The other option is in "Open questions".

### 3. Limits

- Logged-in users only (the default permission of the API).
- The text is one line of 100 characters at most; spaces around it are removed, an empty text
  and a text with a line break or another control character are refused. The admin escapes it.
- The subject and the language are closed lists.
- 5 requests per user and per day (`THROTTLE_PROFILE_SUGGESTION_USER`), counted in Django's
  cache like the other rate limits, refused requests included. Over the limit the API answers
  429 with its own code, `suggestion_limit_reached`, so that the client can say "try again
  tomorrow" rather than "too many attempts". The counter is keyed by the user id and lives one
  day in the cache: it is the only place where a user and "has sent a suggestion" meet, and it
  does not hold the text.
- The route only creates. No list, no detail, no update, no deletion: a user cannot read a
  suggestion back, their own included.

Known limit: with the default in-memory cache the counter is per process and is lost at a
restart (`docs/deployment.md`, "Before going live"). Nothing caps the size of the table; a
person who creates many accounts is slowed by the registration limit.

### 4. Where the box is

One card for the four lists, on the profile page only. `ProfileItemsFields` is also the
optional part of the registration form, where nobody is logged in yet, and a form cannot sit
inside the form of "About me": so the box is its own component, `ProfileSuggestionCard`.

### 5. The privacy page

A paragraph of the privacy policy (`legal.privacy.sections.collection.p3`) names the box and
says what is true of it: read by the team, not shown to other users, kept without the name or
the account, hence not erased with the account.

## Open questions for the product owner

1. **With or without the author?** Built without (decision 2). With the author, the team could
   answer, and block an abuser; the suggestion would then be personal data, possibly sensitive,
   to delete with the account and to describe as such in the privacy policy.
2. **The wording of the paragraph added to the privacy policy**, in French and in English. A
   legal text is hers to decide.
3. The daily limit (5) and the length (100 characters) are first guesses.
