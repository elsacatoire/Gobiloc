---
name: review-writing
description: "Review the interface texts of Gobiloc (French, inclusive French, English) against the writing rules and the lexicon: typography, tu/vous, sentence case, vocabulary, gendered wording, sentences built from pieces, missing translations. Use after adding or changing a text in client/i18n/messages/, before a pull request that touches the catalogs, when someone asks to proofread or check the wording, or runs /review-writing. It reports; it fixes only when asked."
argument-hint: "[diff | all | <namespace>] [fix]  (empty: diff against main)"
allowed-tools: Read, Grep, Glob, Edit, Bash(git diff:*), Bash(git status:*), Bash(git merge-base:*), Bash(grep:*), Bash(npm --prefix client run:*)
---

# Review writing: check the texts against the rules

The rules are `.claude/rules/writing.md`; the words are `.claude/rules/lexicon.md`. Read both
first, entirely. Do not review from memory.

1. **Scope.** `$ARGUMENTS`:
   - empty or `diff`: the texts added or changed since `main`
     (`git diff $(git merge-base origin/main HEAD) -- client/i18n/messages client/app`);
   - `all`: every file of `client/i18n/messages/fr/`, `fr/inclusive/` and `en/`;
   - a namespace (`budget`): that file in every language and in the overlay.
   `fix` after the scope: apply the fixes (step 6). Without it, report only.

2. **Mechanical checks.** Run them on the scope; each hit is a finding unless it is ICU syntax.

   ```bash
   cd client/i18n/messages
   grep -rnE "'|‘|\.\.\.|  | \"$" fr en --include=*.json          # apostrophes, ellipsis, spaces
   grep -rnE '[^0][:;!?]( |"|<)' fr --include=*.json              # French: no \u00a0 before : ; ! ?
   grep -rnE ' [:;!?]' en --include=*.json                        # English: a space before : ; ! ?
   grep -rnE '<[a-z]+> | </[a-z]+>' fr en --include=*.json        # a space inside a tag
   ```

   `npm --prefix client run test -- messages` checks the rest by itself: same keys, variables
   and tags in every language and in the overlay, valid ICU, typography.

3. **Read every text of the scope**, key by key, the French one next to the English one, and
   check, in this order:
   - **Both languages**: the key exists in `fr/` and `en/`, the two texts say the same thing,
     and none is left in the other language.
   - **Voice**: tu in the app and in errors, vous on the information pages; no mix on a screen.
   - **Shape**: sentence case, final punctuation, button as a verb, error as "what failed, what
     to do", empty state, confirmation.
   - **Lexicon**: each thing and action uses the chosen word; a rejected synonym is a finding;
     a recurring word that is not in the lexicon is a finding too ("add to the lexicon").
   - **Gender (French)**: a text that agrees with the reader or with people in the masculine.
     Propose a neutral wording first; if none is natural, the text needs a key in
     `fr/inclusive/` with the forms of the rules. Check that each overlay text still equals
     its base text apart from the inclusive forms.
   - **Idiom**: a calque of the other language, a heavy or administrative turn, a word of the
     code.
   - `legal.json`: typography and typos only.

4. **Read how new texts are used** (only for keys added or changed in a diff): open the
   component and look for a sentence built from pieces (`t("a") + …`, a template string
   around `t()`, two keys side by side that read as one sentence), a plural or a choice made
   in the code, a text left in the component, a case changed in the code, a word space made
   with CSS.

5. **Report.** A table, one line per finding, grouped by file:

   | Key | Now | Proposed | Rule |
   |---|---|---|---|

   Then, apart: the vocabulary questions that need the product owner (a new word for the
   lexicon, two candidates), and the gendered texts left for the overlay. Say when a file has
   no finding. Do not report a text that follows the rules.

6. **Fix** (only with `fix`, or when the user says so after the report). Edit the catalogs;
   keep keys, variables and tags. Change the same key in every language when the meaning
   changes, and the overlay text when its base text changes. Update the tests of
   `client/__test__/` and `e2e/tests/` that quote a changed text (in a test, write a normal
   space where the text has `\u00a0`: the test libraries normalise spaces). Then:

   ```bash
   npm --prefix client run format
   npm --prefix client run check
   ```

   A new decision about a word goes in `.claude/rules/lexicon.md`, with the rejected
   synonyms.
