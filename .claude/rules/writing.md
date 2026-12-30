# Writing rules (interface texts, French and English)

How to write a text of the interface, in `client/i18n/messages/<locale>/<namespace>.json`.
The words to use are in `.claude/rules/lexicon.md`; the mechanics (keys, files, overlays, tests)
are in `docs/i18n.md`. The `/review-writing` skill checks texts against this file.

## Before writing

- A new text is added to **every language** in the same change (`fr/` and `en/`), under the
  same key, with the same variables and tags. No text left in the other language "for later".
- Look up each thing and each action in the lexicon. A word that is not there yet is added to
  it in the same change, in both languages.
- French is written neutral first (see "Gender"). When the French text stays gendered, its
  inclusive form goes in `fr/inclusive/<namespace>.json`.

## Voice

| | French | English |
|---|---|---|
| In the app (login, home, lists, budget, profile) and in every error | **tu**: "Connecte-toi", "Tu n’as pas encore de colocation." | **you**, contractions allowed: "You don’t have a flat share yet." |
| Information pages under `/gobiloc` (presentation, contact, legal) and the links between them (`about`, `legal`, `common.links`) | **vous**: "Créez un compte dès maintenant" | **you**, no contractions on the legal pages |
| A button that acts on the user's own thing | first person: "Créer mon compte", "Supprimer mon compte" | "Create my account", "Delete my account" |

- Never mix tu and vous on one screen. An error is shown inside the app: it says tu.
- Simple, warm, direct. No jargon and no word of the code: not "todo", "checklist", "fetch",
  "contexte", "données de l’utilisateur".
- No blame, no exclamation mark in an error. An exclamation mark is for good news only
  ("Copié !"), one at most.
- English uses British spelling ("organise", "customise", "behaviour") and British date order.
- The brand is written **Gobiloc**, with a capital, in every language.

## Shape of a text

- **Sentence case** everywhere, in both languages: a capital on the first word and on proper
  nouns only. "Conditions générales d’utilisation", "Privacy policy", not "Politique de
  Confidentialité", "Terms of Use". A term defined in a legal text keeps its capital
  ("les Conditions", "the Terms").
- A full sentence ends with a period, a question mark or an exclamation mark. A title, a
  button, a label, a placeholder, a column header and a menu entry have no final period.
- Button: a verb, infinitive in French ("Créer une liste", "Se connecter"), bare verb in English
  ("Create a list", "Log in"). The button that submits a form says what it does, not "OK" or
  "Valider".
- Action in progress: the noun and an ellipsis in French ("Connexion…", "Enregistrement…"), the
  -ing form in English ("Logging in…", "Saving…").
- Empty state: "Aucune liste pour le moment." / "No lists yet."
- Confirmation: a question that names the action and its object, then the consequence in a sentence:
  "Supprimer cette liste ?" and "Toutes ses tâches sont supprimées avec elle." / "Delete this list?"
  and "All its tasks are deleted with it." The button says the action, not "OK" or "Oui".
- Error: what could not be done, then what to do. "Impossible de charger la liste. Réessaie."
  / "Could not load the list. Please try again." Not "Erreur lors de la récupération de…".
  A validation error says what to enter: "Choisis un pseudo." / "Please choose a username."
- Label of a field: a noun, no colon ("Nom de la liste"). A label followed by a value is one
  message with the value inside ("Catégorie : {category}").
- An `alt` text or an `aria-label` is a text like the others: in the catalogs, in every
  language, and it says what the image or the button is ("Supprimer la liste {name}").
- Keep texts short: a translation can be a third longer than its source, and the mobile menu
  has room for one short word.

## Messages that do not break (ICU)

- **One sentence is one message.** Never build a sentence in the code from several keys or
  with `+`: word order and agreements change between languages.
- **A variable goes inside the message**: `"Bonjour {name}"`, `"Liste : {name}"`. Never a text
  cut around a variable (`t("hello") + name`, a key `prefix` and a key `suffix`).
- **Markup goes inside the message** as a tag, read with `t.rich`:
  `"Pas encore de compte ? <link>Créer un compte</link>"`. Spaces stay outside the tags
  (`"à <link>{email}</link>"`, not `"à<link> {email}</link>"`): a space inside a link is
  underlined, and a missing one is not fixed with a CSS margin.
- **Plurals use ICU `plural`**, with the number inside:
  `"{count, plural, =0 {Aucune tâche} one {# tâche} other {# tâches}}"`. No "(s)", no
  `count > 1 ? … : …` in a component. French `one` covers 0 and 1, English `one` covers 1 only:
  write each language's own forms.
- A choice between a few fixed cases uses ICU `select`, not two keys glued together.
- A variable is a value (a name, a number, a date), never a piece of sentence chosen by the
  code. Dates, numbers and amounts are formatted by the code with the locale (`useFormatter`,
  `formatDate`), then passed as a variable.
- Do not change the case of a text in the code (`toUpperCase`, `capitalize`): write it the way
  it is shown.
- Do not reuse one key for two places because the French text is the same today: another
  language, or the inclusive variant, may need two texts.
- Variables and tags keep the same names in every language and in the overlay (a test checks it).

## Typography

Both languages:

- Apostrophe: the typographic one, `’` (U+2019). Never `'` and never `‘`.
- Ellipsis: one character, `…` (U+2026), not three dots.
- No double space, no space at the start or the end of a text.

French:

- A **non-breaking space** before `:` `;` `!` `?`, and inside the quotation marks `«` `»`. It is
  written as the escape `\u00a0` in the JSON files, so that it can be seen in a review:
  `"Erreur\u00a0: {message}"`, `"Copié\u00a0!"`, `"«\u00a0Supprimer mon compte\u00a0»"`.
  The colon of an address (`https://`) is not punctuation: it takes no space.
- Quotation marks are `«` and `»`.
- An amount is the number, a non-breaking space, then the symbol: "40,00 €". The code formats
  it with the locale; a text never holds the symbol next to a variable.
- Capitals keep their accents: "À propos", "Équilibre".
- Abbreviations end with a period: "Moy.", "etc."
- "e-mail" has a hyphen; an imperative and its pronoun too ("Connecte-toi").

English:

- No space before `:` `;` `!` `?`.
- Quotation marks are `“` and `”`.
- An amount is the symbol then the number: "€40.00", formatted by the code.

## Gender (French)

1. **Neutral first.** Say it without a gender when natural French allows it, in the base
   catalog, for both styles:
   - an epicene word: "colocataire", "membre", "personne", "tout le monde" (not "tous");
   - a noun or a verb in place of an adjective or a participle that agrees with the reader:
     "Envie de rejoindre la communauté ?" (not "Prêt à rejoindre…"), "Tu as déjà un compte ?"
     (not "Déjà inscrit ?"), "Bienvenue" (not "Bienvenu");
   - the reader in place of a category of people: "vos besoins" (not "les besoins de nos
     utilisateurs"), "Vos droits" (not "Droits des utilisateurs").
2. **The overlay for the rest.** A text that stays gendered in the base gets its inclusive
   form in `client/i18n/messages/fr/inclusive/`, written by hand with these forms only:

   | Case | Form | Example |
   |---|---|---|
   | Singular: adjective, participle, determiner | the masculine, a median point `·`, the feminine ending | "Déjà connecté·e ?" (`common.links.useGobiloc.homeText`), "Aucun·e colocataire trouvé·e." (`home.flatmates.empty`) |
   | Plural | one median point only, then the feminine ending and the `s` | "invité·es", "connecté·es" (not "invité·e·s") |
   | Epicene word | unchanged; only what agrees with it changes | "colocataire", "les colocataires" |
   | Endings that differ by more than a letter | a doublet, feminine first | "celles et ceux", "les utilisatrices et utilisateurs" (not "ceux·elles", "utilisateur·rices") |

   - The median point is `·` (U+00B7), never a dot, a hyphen or parentheses.
   - The text must still make sense read aloud by a screen reader: a full ending after the
     point, or a doublet, or a rewording.
   - An overlay text is the base text with the inclusive forms, word for word otherwise: when
     the base text changes, the overlay text changes with it.
   - No overlay key for a text that is already neutral, or whose text equals the base.

English has no inclusive variant: use "they" for one person whose gender is unknown, and
"everyone" rather than "all users".

## Legal pages

`legal.json` is a legal text: fix its typography and its typos, keep its words. A change of
meaning is decided by the product owner, not in a writing pass.
