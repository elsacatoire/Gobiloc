# Evaluation: how the client handles its forms

Answer to [issue #271](https://github.com/elsacatoire/Gobiloc/issues/271): would the client
benefit from another way to handle forms, with local state or a library? Only if it helps
maintenance, good practice and understanding.

**Short answer: keep the local state, add one small shared hook, no library.** The fields are
simple and easy to follow today. What is repeated, and sometimes forgotten, is what happens when a
form is sent. A hook of 25 lines does that part once. A library would replace the simple part and
leave the same amount of code.

**Done since** ([#281](https://github.com/elsacatoire/Gobiloc/issues/281)): the hook is
`client/utils/useSubmit.ts`, and the forms use it, except the login and the profile details. It has one
more step than the one tried below: the fields are read and checked first (`read`), then sent (`send`).
A field to correct is said at once, without blocking the button for a moment. How to write a form is in
`.claude/rules/frontend.md`; the rest of this page is the study as it was made.

Code references are to `main` at `39a8460`. Everything below marked "tried" was written, measured,
and not kept.

## Where the forms stand

15 forms, all built the same way: one `useState` per field, one for the error, one for "sending",
and a `submit` function. The paths are shortened.

| Form | File | Fields | Lines |
|---|---|---|---|
| Register | `auth/RegisterCard.tsx` | 4, and the optional part | 260 |
| Create a flat | `home/CreateFlatCard.tsx` | 3, and a list of names | 229 |
| Profile details | `profile/ProfileDetailsCard.tsx` | 10, in one object | 223 |
| Document | `documents/DocumentForm.tsx` | 4 | 147 |
| Name and avatar | `profile/EditProfile.tsx` | 2 | 140 |
| Password | `profile/ChangePassword.tsx` | 3 | 126 |
| Login | `login/user/page.tsx` | 2 | 124 |
| Suggestion | `profile/ProfileSuggestionCard.tsx` | 2 | 121 |
| Expense | `expense/ExpenseForm.tsx` | 3 | 117 |
| New budget | `expense/NewBudgetForm.tsx` | 2 | 106 |
| New checklist | `list/ListForm.tsx` | 2 | 104 |
| Text in place | `common/InlineEdit.tsx` | 1 | 101 |
| Edit the flat | `profile/EditFlat.tsx` | 2 | 100 |
| Join a flat | `home/JoinFlatCard.tsx` | 1 | 79 |
| New task | `list/[listId]/TaskForm.tsx` | 1 | 34 |

**What works**: anyone who knows React can read them; the rules on the fields are short (a name is
required, a link starts with `https://`); the API has the last word and its codes are translated in
one place (`handleError`).

**What does not**: each form writes again the same sequence, about 12 lines: clear the error, check,
say "sending", call, show the reason if it fails, stop "sending". Written by hand many times, it
differs:

- **Three forms can be sent twice.** The expense, the new checklist and the new task do not block
  their button while the API answers: on the first two, two clicks make two calls (checked with a
  test); the task is written the same way. A double tap on a slow network adds the expense twice,
  and the balances follow.
- The same two things have several names: `submit` or `handleSubmit`, and `isSaving`, `isLoading` or
  `isSending`.
- `ListForm` does not check that the name is filled; the others do.

## The options

| | Code | Weight | Fits the project |
|---|---|---|---|
| **1. Keep as is** | - | - | The double sending stays, to fix form by form |
| **2. A shared hook, `useSubmit`** | Tried on 5 forms: **64 lines less**, for a hook of 25 | None | Same style as today, one thing to learn |
| **3. React Hook Form and Zod** | Tried on 2 forms: **the same number of lines** (77 added, 77 removed) | **+37 kB** compressed | A second way to write a field, two libraries to learn and update |
| **4. The form actions of React 19** | Not tried | None | React empties the fields when an action returns an error [1]; we keep what was typed, so each form would have to put it back |
| **5. `useMutation` of TanStack Query** | Not tried | None, already there | Gives the same as the hook, with more options than a form needs |

About option 3, which is the usual answer: these libraries earn their place with long forms, steps,
fields that depend on each other, or an error under each field while typing. Gobiloc has one form of
that kind at most (register). Two more points against it here: the messages of Zod are free texts,
where ours are keys checked by TypeScript; and `watch`, a common function of React Hook Form, is on
the list of what the React Compiler cannot optimize.

## Recommendation: `useSubmit`

```tsx
const [name, setName] = useState(flat.name);
const { submit, isSending, error } = useSubmit(async () => {
	if (!name.trim()) throw new AppError("flatNameRequired");
	onSaved(await updateFlat({ name: name.trim() }));
});

<form onSubmit={submit}>
	…
	<ErrorMessage error={error} />
	<Button type="submit" disabled={isSending}>{t("save")}</Button>
</form>
```

The fields do not change. The hook refuses a second sending, clears and sets the error, and says
when the form is being sent. A field to correct is an `AppError`, the class the services already use.

**What the trial showed**: on the 5 forms (expense, document, new checklist, edit the flat,
password), 42 of 44 tests passed without a change. The other two look for the message of a missing
field right after the click; it now comes an instant later, so they have to wait for it. The hook
must also be declared before a function that clears its error.

**Where not to use it**: login, whose action returns the error instead of throwing it, unless that
changes too; and the profile details, which have two ways to send.

## If we go

One issue, "Forms are sent the same way everywhere", size S to M:

- [ ] `useSubmit` exists, with its tests, a double sending included.
- [ ] The forms above use it, except the ones named with their reason.
- [ ] An expense, a checklist and a task cannot be sent twice.
- [ ] `.claude/rules/frontend.md` describes how to write a form, in a few lines.

It goes well with #223 (same controls everywhere) and #222 (same hints everywhere): those are about
how a form looks, this one about how it is sent. **The double sending is worth fixing now**, whatever
is decided here.

**What would change this answer**: a form in several steps, or errors shown under each field while
typing. React Hook Form would then be the first candidate.

## Sources

1. React, [`<form>`](https://react.dev/reference/react-dom/components/form), "React resets all
   uncontrolled field elements", and its section on keeping the values

Measures: total JavaScript of the client, compressed, 473.8 kB today, 471.4 kB with the hook on 5
forms, 511.1 kB with the two libraries on 2 forms. A visitor downloads a part of it.
