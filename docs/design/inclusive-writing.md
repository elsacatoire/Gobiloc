# Design: inclusive writing as an option

Status: **built**. Designed for issue
[#169](https://github.com/elsacatoire/Gobiloc/issues/169); built by the issues of the
[plan](#plan) below, all closed: #176 (variants in the loader), #177 (the switch), #178 (the
choice saved in the account), #179 (neutral rewording), #180 (the French inclusive overlay),
#181 (a code with every API error), #182 (the codes translated in the client), #183 and #184
(the checks), with #174 (writing guide) and #175 (amounts and currency).

This page is kept as the record of the decisions. Its text is the proposal as it was written
before the work: "What exists" and the future tense describe that moment. What the code does
today is in [i18n.md](../i18n.md) (writing styles, the account, errors, checks) and in
[api.md](../api.md#errors) (the error codes).

## The need

Gobiloc wants to be inclusive, and French inclusive writing ("colocataire·s", "prêt·e") is part
of that. It is also harder to read for some people (dyslexia) and is read badly by screen
readers. So it has to be a choice of the user, like the language is: the same screen, in French
or English, with or without inclusive writing.

The same work is the moment to stop showing texts that come from the API: an error must reach
the user in their language and their writing style, so the API has to send codes, not sentences.

## What exists

Issues #167 and #168 gave the base (see [i18n.md](../i18n.md)):

- every text is in a catalog (`client/i18n/messages/<locale>/<namespace>.json`), read with
  next-intl; no text in a component;
- two languages, French (the reference) and English; the user chooses with a switch, the choice
  is kept in a `locale` cookie read by the server;
- errors travel as keys (`AppError`, `ErrorKey`); the client never shows a text of the API. It
  guesses the message from the HTTP status and from which field the API complains about.

Read in the French catalog (271 texts): about ten texts are gendered, among them "Prêt à
rejoindre la communauté", "Déjà connecté ?", "Ancien colocataire", "Aucun colocataire trouvé",
"nos utilisateurs". English has none.

## Decisions

### 1. Two settings, not one

The language and the writing style are two independent choices:

| Setting | Values | Applies to |
|---|---|---|
| Language | `fr`, `en`, later others | everything |
| Writing style | `standard`, `inclusive` | the languages that have an inclusive variant (French today) |

A single list ("Français", "Français inclusif", "English") was rejected: it mixes two questions,
and it grows by two entries for each language that has a variant.

The writing-style switch is shown only when the current language has a variant. Choosing English
keeps the stored style, so coming back to French gives the same writing as before.

### 2. A variant is an overlay, not a copy

An inclusive variant is a second, small catalog that holds **only the texts that differ**:

```
client/i18n/messages/fr/home.json                 base: every text
client/i18n/messages/fr/inclusive/home.json       only the keys that change
```

```json
// fr/home.json
{ "flatmates": { "title": "Les colocs", "empty": "Aucun colocataire trouvé." } }

// fr/inclusive/home.json
{ "flatmates": { "empty": "Aucun·e colocataire trouvé·e." } }
```

When the style is `inclusive`, the loader merges the overlay over the base, key by key. A key
that is missing in the overlay shows the base text: nothing can be forgotten, and a new text
works at once in both styles.

A full copy of the catalog per style was rejected: 271 texts to keep in step for about ten real
differences. A flag inside each message (ICU `select`) was rejected too: it puts both writings
in one string, which is hard to read and to translate, and every call would have to pass the
style.

Components do not change: `t("flatmates.empty")` returns the right text. Only the provider
knows the style.

### 3. Texts are written by hand

No library is used to produce inclusive French from standard French. Turning "Déjà connecté ?"
into good inclusive French is a writing decision (a median point, or a rewording such as "Déjà
un compte ?"), not a rule a program applies safely: agreements, plurals and wording depend on
the sentence. Existing libraries were not evaluated in depth: the need here is about ten
sentences, which does not justify a dependency.

next-intl stays the only i18n dependency. The overlay merge is about twenty lines of our own
code, covered by tests.

### 4. Write the base neutral first

Many gendered texts disappear with a rewording that suits everyone ("Bienvenue", "Tu as déjà un
compte ?", "les personnes de la coloc"). The base French catalog should prefer these wordings.
The inclusive overlay is then only for the texts where no natural neutral wording exists, and
uses the median point there.

This keeps the overlay small and makes the standard style already respectful.

### 5. The default style

**Decided by Elsa (review of #172, 2026-12-27): standard by default, inclusive when really
needed.**

The base, written neutral first (decision 4), is what a new visitor sees; inclusive writing is
one click away. It is the safest for screen readers and for readers with dyslexia, who are the
ones a default can hurt.

The other option, inclusive by default, was not kept: it states the project's position at first
sight, but the people who struggle with it must find the switch first.

The default is one constant in the code.

### 6. Where the choice is stored

Now, in the browser: a second cookie, `writing`, next to `locale`, read by the server layout.
Same mechanism as the language, so no flash and no extra request.

Then, in the account: two fields on the user (`language`, `writing_style`), sent by the user
route. At login the client copies them to the cookies; changing a switch while logged in saves
them. A logged-out visitor still has the cookies. Storing the language on the account is also
what the API needs the day it sends an email.

### 7. Not chosen: adapting texts to the gender of the user

Asking each person their gender to write "connectée" or "connecté" is another feature. It asks
for a sensitive piece of data, does not cover people who use neither form, and does nothing for
texts about several people. It is out of scope.

### 8. The API sends codes

Today the client guesses: a 409 with `email` in the body means "email taken". This breaks as
soon as the API has two reasons for the same status, and the texts written in the API
(`"The current password is wrong."`) can never be shown.

Target: every error answer of the API has the same shape, with a stable code.

```json
{
	"code": "validation_error",
	"detail": "Invalid input.",
	"errors": [
		{ "field": "email", "code": "email_taken", "detail": "A user with this email already exists." }
	]
}
```

- `code` is the contract: lower snake case, never renamed once released. `detail` stays in
  English, for developers and logs; the client never shows it.
- One DRF exception handler (`EXCEPTION_HANDLER`) builds this shape for every error: validation,
  permission, not found, throttling, authentication. Serializers and views raise errors with a
  `code=`.
- The codes are listed in one file of the API and in `docs/api.md`.
- The client keeps a table "API code → key of the `errors` namespace" and translates the key.
  An unknown code falls back to the generic message of the HTTP status, as today, so a new code
  never breaks an old client.
- A test fails when a code of the API has no translation.

The API does not translate. Django's own i18n (`LocaleMiddleware`, `.po` files) is not used:
texts would live in two places, in two formats, and the inclusive variant would have to be built
twice.

## Accessibility notes

- `<html lang>` already follows the language. The writing style does not change it.
- Both switches are real `<select>` elements with a label, reachable on the login page, so a
  person can choose before reading anything else.
- A text in the overlay must still make sense read aloud. Prefer the median point with a full
  ending ("colocataire·s", "prêt·e") to forms a screen reader cannot say.

## Plan

Ten steps, in the order they can be done. Each is small enough for one pull request. Eight have
their own issue; two are part of issues Elsa opened on a wider subject (#174, #175).

### Build the option

1. **Add writing-style variants to the i18n loader** (#176).
   Done when: `config.ts` declares which locales have an `inclusive` variant;
   `getMessages(locale, style)` merges the overlay over the base; the layout reads a `writing`
   cookie; tests cover the merge and the fallback; a test fails when an overlay holds a key that
   is not in the base, or changes its variables or tags. No visible change (the overlay is
   empty).
2. **Add the writing-style switch** (#177).
   Done when: a switch sits next to the language switch (login page, profile, desktop footer),
   only for a language that has a variant; it writes the cookie and the page renders again; its
   labels exist in both languages; a test covers it.
3. **Save the language and the writing style in the account** (#178).
   Done when: the user has `language` and `writing_style` fields (migration, serializer,
   `docs/api.md`); the client sets the cookies from them at login and saves a change of either
   switch; a logged-out visitor keeps working with the cookies alone; tests on both sides.

### Migrate the interface

4. **Clean the French base texts** (#179 for the neutral rewording; typography and vocabulary
   in #174).
   Done when: apostrophes are `’` everywhere; one word per thing ("colocation", "liste",
   "tâche", "pseudo", "e-mail"); "À propos" has its accent; gendered texts that have a natural
   neutral wording are reworded. The end-to-end test and the unit tests follow.
5. **Write the French inclusive overlay** (#180).
   Done when: every remaining gendered text of the base has its inclusive form in
   `fr/inclusive/`; someone who writes inclusive French has read them; the choice of forms is
   written down (step 7).
6. **Format amounts by locale** (part of #175).
   Done when: amounts are formatted with the locale ("40,00 €" in French, "€40.00" in English)
   in one helper, not with `toFixed` in components.
7. **Write the writing guide** (part of #174).
   Done when: `docs/i18n.md` says how to write a text for Gobiloc: tone (tu / vous), neutral
   first, which inclusive forms are used, the glossary French ↔ English, and that a new text is
   added to every language.

### Migrate the API

8. **Return a code with every API error** (#181).
   Done when: one exception handler gives the shape of decision 8 to every error; every
   `ValidationError`, `PermissionDenied` and `NotFound` of the project has a code; the codes are
   listed in one module and in `docs/api.md`; tests check the shape on each kind of error.
9. **Translate API error codes in the client** (#182).
   Done when: `handleError` reads `code` and `errors[].code` and maps them to keys of the
   `errors` namespace, in both languages; `registrationError` and the profile service no longer
   guess from the status and the field names; an unknown code falls back to the message of the
   status.
10. **Check that every API code has a translation** (#183; the checks on translation keys
    themselves are #184).
    Done when: a test (or a CI step) reads the list of codes of the API and fails when the client
    table misses one.

Steps 1, 4, 6 and 8 do not depend on each other. 2 needs 1; 5 needs 1 and 4; 3 needs 2; 9 needs
8; 10 needs 9.
