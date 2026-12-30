# Frontend rules (`client/`)

## How the code is organised

| Folder of `client/` | Holds |
|---|---|
| `app/<page>/` | A page (`page.tsx`) and the components only it uses |
| `app/components/<subject>/` | The components several pages use |
| `api/services/` | One function per call to the API |
| `api/queries.ts` | What the pages read, for `useQuery` |
| `context/` | What the whole app shares: the session, the cache, the confirmation dialog |
| `types/` | The types of what the API sends and accepts |
| `utils/` | Functions and hooks without interface |
| `i18n/` | The texts and the languages |
| `__test__/` | The Jest tests, their `fixtures/` and `helpers/` |

`docs/getting-started.md` has the map file by file. Where a component goes:

- In the folder of its page first: `client/app/<page>/components/`.
- In `client/app/components/<subject>/` when a second page needs it (the home page, which has no
  folder of its own, keeps its components in `home/`). The folder has a word of the product
  (`flat`, `flatmates`, `profile`), not a technical one.
- In `client/app/components/common/` when it knows nothing about flats, users or the API.
- A file has the name of the component it holds, and the component of a page ends with `Page`
  (`ChecklistsPage`), a different name for each page. The list is a `checklist` in all the client
  code; `todo` is only in the addresses and the fields of the API.
- An import that leaves its folder starts with `@/`, never with `../` (ESLint checks it).

## TypeScript

- ESLint runs the recommended preset of typescript-eslint, with the types
  (`client/eslint.config.mjs`), and refuses what a library marks as deprecated. An exception has its
  reason written next to it.
- What comes from outside (an answer of the API, the storage of the browser) gets its type where it
  enters: `apiClient.post<AuthTokens>(…)`. No `any` goes further.
- A promise nobody waits for says so with `void`, and only when a failure has nothing to say to the
  user (`void queryClient.invalidateQueries(…)`).

## Names, components and comments

- A component is an arrow function (ESLint checks it) and the default export of its file, with its
  props in a type named after it: `const ExpenseForm = ({ onAdded }: ExpenseFormProps) => …`. No
  `React.FC`. A file of `context/` exports several things, by name.
- A prop that is an event is `on…` (`onDelete`); the function a page writes for it is `handle…`
  (`handleDelete`).
- A state and its setter have the same name: `[isSaving, setIsSaving]`.
- A function that wraps a page is `with…` (`withAuth`): `is…` is for a yes or no.
- A type of `types/` has the name of the thing (`Budget`, `Flatmate`), with no `Type` at the end.
  What the API accepts ends with `DTO` (`ExpenseDTO`). A document is a `FlatDocument`: `Document` is
  the page, for a browser.
- A comment says why, in one or two lines, when a good name is not enough: a rule of the product, a
  trap, what the API does. It does not repeat the name of the function, nor tell what the next line
  does. A longer reason goes in `docs/`, with its path in the comment.
- A list of fixed values is an object or an array `as const`, with its type taken from it
  (`utils/currency.ts`), not an `enum`.

## Calling the API

- One API client. Calls go through the two axios clients of `client/utils/api.ts` (`apiClient`, and
  `apiFlatClient` for the routes of the user's flat), which add the token and refresh it. No
  `fetch` or bare `axios` call in a component or a context (ESLint checks it).
- One function per call, in `client/api/services/<resource>Service.ts`, typed with the types
  of `client/types/`. Components call these functions, not the clients: ESLint refuses an import
  of `@/utils/api` outside `api/services/`.
- A type of `client/types/` says what the serializer sends, and a `…DTO` type what it accepts:
  no field the API ignores (the flat, the checklist and the budget come from the URL), no id
  the answer does not carry. Change both in the same pull request.
- A list of values kept on both sides (avatars, diets, allergens, statuses, languages, writing
  styles, currencies) has a Jest test that compares it with the server file
  (`client/__test__/sharedLists.test.ts`, `currency.test.ts`). A new shared list joins it.
- No hard-coded URL. The address of the API comes from one place (an environment variable read
  by the client). It is `NEXT_PUBLIC_API_URL`, read in `utils/api.ts` only.

- A slow API is handled once. The clients have a timeout and report each request to
  `client/utils/apiWait.ts`; `WakeUpNotice`, mounted in `AppShell`, says that the app is waking
  up. No timeout, no "this takes long" message and no retry in a page, a service or a hook; the
  delays are the constants of `apiWait.ts`, not environment variables. A new axios client is
  built with `createWaitingClient`.

## Loading data and showing status

- What the app reads from the API is in one cache shared by the pages (TanStack Query). A page
  reads with `useQuery(checklistsQuery(user?.flat_id))`: the queries are all in
  `client/api/queries.ts`, one per thing read, and a new one goes there. No `useQuery` with a key
  written in a page, no `useEffect` that calls a service, no copy of the data in a `useState`.
- After a change made by the user, put the answer of the API in the cache with `changeData`
  (`client/api/queries.ts`); do not read everything again. When the result is not known (a group
  of calls that half failed), use `invalidateQueries`.
- How long data stays fresh is `FRESH_FOR_MS` (`client/api/queryClient.ts`), the same for all. No
  timer (`refetchInterval`): it would keep the API awake for nobody.
- Before adding a call, look for the data in what is already read: a checklist comes with its
  tasks, a budget with its expenses, the flat with its flatmates
  (`docs/audit/2026-12-api-calls.md`).
- While there is no data yet, the page shows `<PageStatus isLoading={isLoading} error={error} />`.
  When a later read fails, it keeps its data and shows `<PageStatus error={error} />` above it.
- The error of a form or of an action is `<ErrorMessage error={error} />`, which translates its key. An
  error with its own text is `<ErrorText>`. Both are in `app/components/common/`, with `PageStatus`:
  `ErrorText` is the only place that decides how an error looks and holds `role="alert"`.
- The line that helps to fill a field is `<FieldHint id={…}>`, and the field names it in
  `aria-describedby`. No class for its size or its colour.

- A form is sent with `useSubmit` (`client/utils/useSubmit.ts`): `read` checks the fields and throws
  an `AppError` for one to correct, `send` calls the API and does what follows a success. The hook
  refuses a second sending and holds the error; the form shows `<ErrorMessage error={error} />` and
  its button is `disabled={isSending}`. `once: true` when a success opens another page. Each field
  keeps its own `useState`; no form library (`docs/design/form-handling.md`).
- Two forms do without it, with the reason in the code: the login and the profile details.
- A page is in one `<PageContainer>` (`app/components/common/`), which gives its width (`page`, `wide`,
  `text`, `form`) and the space between its parts. No `max-w-*` nor `m-auto` for a page.
- A page has one `<h1>`, `<PageTitle>`; the title of a part or of a card is `<SectionTitle>` (`<h2>`), and a
  part of a card has an `<h3>`. When the name of the page is not in its content, the title is
  `<PageTitle hiddenOnPhone>`: there it is for screen readers only. The headers hold no heading. A Jest test (`titles.test.tsx`)
  checks where the tags are written, and the visual tests count the `<h1>` of each page.
- A colour is a token (`text-hint`, `bg-muted`; `docs/theme.md` lists them), for an icon too: no palette
  class, no `color` prop. `npm --prefix client run colours:check` fails on them.
- A status or a short word in a rounded shape is `<Badge>` (`app/components/common/`).
- A link of a menu is `<MenuLink>` (`app/components/layout/`): it knows if its page is open, and is the
  only place for that look and for `aria-current`.
- A link in a text is `<TextLink>` (`app/components/common/`). What opens a page and looks like a button is
  `<Button asChild><Link href="…">…</Link></Button>`: no button inside a link, no `onClick` that only
  calls `router.push`.
- A list to choose from is `<Select>` (`app/components/common/`), the select of the browser with the
  look of `Input`; the currencies are `<CurrencySelect>` (`app/components/budget/`). A box to tick is
  `<Checkbox>` (`ui/`). No `<select>` and no class for their colours in a page.
- An action that cannot be undone asks first, with `useConfirm()` (`client/context/ConfirmProvider.tsx`):
  a question (`title`), what follows from it (`text`), and a button with the verb of the action. No
  `window.confirm`. A test answers with `answerConfirm("Supprimer")` (`__test__/helpers/confirm.ts`).
- A short text changed where it is shown (the name of a list, a task) uses `InlineEdit`
  (`app/components/common/`): it holds what is typed, saves on Enter, and shows
  the error next to the field.

## Rendering

- The React Compiler memoizes components and hooks at build time (`reactCompiler` in
  `client/next.config.mjs`). No `useMemo`, `useCallback` or `React.memo` by hand.
- It skips a component it cannot read: no `finally`, and no condition (`? :`, `||`, `?.`) directly
  inside a `try`. Prepare the value before the `try`; reset the state after the `catch`. The
  ESLint rule `react-hooks/todo` reports most of these cases.
- The row of a list that can get long is a component of its own, so that one change renders one
  row (`docs/audit/2026-12-react-rendering.md`).

## Phones and the installed app

- What is fixed to an edge of the screen (a header, a menu, a notice) adds the safe area of that
  edge to its padding or its position (`pt-[calc(0.5rem+env(safe-area-inset-top))]`), or it goes
  under the notch or the home bar.
- There is no reload button in the installed app: a page shows fresh data by itself (the shared
  cache does it) and offers a way back.
- On a touch screen the text of a field is 16 pixels (`globals.css`): below, an iPhone zooms the
  page and stays zoomed.

## Session

- `client/utils/auth/session.ts` is the only file that reads or writes `localStorage` and that
  names its keys. A new stored value, or a new way to end the session, goes there.
- A component reaches the session with `useAuth()` (`client/utils/auth/useAuth.ts`), never with
  `useContext(AuthContext)`.

## Errors

- An error reaches the user: a failed call shows a message on the screen. `console.log` alone
  is not error handling.
- Services throw an `AppError` that carries the key of a message (`errors` namespace); the
  component catches it, gets the key with `handleError` and shows `tErrors(key)`. A component
  never sets a key of its own in a `catch` that received an `AppError`.
- A service call goes through `request(call, "<fallbackKey>")` (`client/api/request.ts`): the
  message comes from the code of the API, through the table `apiErrorKeys`
  (`client/api/apiError.ts`), else from the fallback key. No `try / catch` in a service, except
  where the answer itself has a meaning (`login`, `createAccount`)
  or one message is wanted whatever the reason (`savePreferences`).
  Never choose a message from the status, from the name of a field or from `detail`.
  Every code of the API has an entry in the table: a Jest test compares it with
  `server/api/error_codes.json`.

## Texts

- No interface text in a component, a service or a helper: texts live in
  `client/i18n/messages/<locale>/<namespace>.json` and are read with `useTranslations`
  (next-intl). `docs/i18n.md` has the rules (keys, variables, plurals, errors, new language).
- One sentence is one message; never build a sentence from pieces.
- How to write a text (tone, typography, plurals, gender): `.claude/rules/writing.md`. A new
  text goes in every language.
- A text nothing reads any more is removed from every locale: `npm --prefix client run i18n:check`
  fails on a missing or unused key.
- A test renders a component with `renderWithIntl` (`client/__test__/helpers/render.tsx`), which
  also gives it an empty cache; pass `queryClient` to go from one page to another with the same.
- An amount of money is written by `formatAmount` (`client/utils/currency.ts`), with the
  currency of the budget and the conventions of the locale. No `toFixed`, no "€" in a
  component or in a message.

## Checks

- `npm --prefix client run check` runs every client check, like CI. Its parts are the
  `scripts` of `client/package.json`: run one alone with `npm --prefix client run <script>`.
- Biome: fix with `npm --prefix client run format`.
- The i18n check compares the catalogs with each other and with the code (missing, extra and
  unused keys, variables and tags; `docs/i18n.md`, "Checks").
- Jest: tests in `client/__test__/`. The coverage it prints counts every source file of the
  client, tested or not, except `components/ui/`. A test mocks the API at the service or at
  the client (`jest.mock("@/api/services/…")`, an axios adapter), never the network.
- The objects of a test come from the builders of `client/__test__/fixtures/` (`aUser()`,
  `aSessionUser()`, `aFlat()`, `aFlatmate()`, `aBudget()`, `anExpense()`, `aChecklist()`), typed
  with the types of `client/types/`: a test gives only what it checks
  (`anExpense({ amount: "12.50" })`). No user, flat, expense or checklist written whole in a
  test file; a new type gets its builder there.
- `next/navigation` and `useAuth` are mocked with the helpers of `client/__test__/helpers/`
  (`navigation.ts`: `router`, `route`; `auth.tsx`: `logIn()`, `logOut()`, `authActions`,
  `<LoggedIn>`); the line to write in the test file is at the top of each helper.
- `client/jest.setup.ts` loads jest-dom and the `ResizeObserver` stub for every test file: a
  test imports neither.

## Generated code

`client/app/components/ui/` holds the shadcn components (style "default", Tailwind 3). They are
written by the shadcn CLI, are ours to change within the limits below, and are ignored by Biome.

- Add a component with the CLI, from `client/`: `npx shadcn@latest add <name>`.
  `client/components.json` makes it write to `app/components/ui/` and import `cn` from
  `@/app/lib/utils`: do not move the file or fix its imports by hand. Commit the file as the CLI
  wrote it, with the packages it added to `package.json`.
- Compare a component with the registry before updating it:
  `npx shadcn@latest add <name> --diff` (writes nothing). `add <name> --overwrite` replaces the
  file and drops the project changes listed below: put them back in the same commit.
- Colours have a light and a dark value (`docs/theme.md`, "Dark theme"). Never write a `dark:` class:
  `colours:check` refuses it. Look at a new screen in both themes.
- Colours and radius come from the theme (the variables of `client/app/globals.css`, mapped in
  `client/tailwind.config.ts`), not from classes written in `ui/`. The variables are written as
  space-separated HSL channels (`172 70% 77%`, no commas), or the opacity classes
  (`bg-secondary/80`) compile to invalid CSS. `docs/theme.md` lists the tokens and when to use
  each; `button.tsx` holds no palette class (`bg-teal-700`), a Jest test checks it.
- A file of `ui/` may be changed by hand for two things only: a variant added to its `cva`
  list, and a text moved to the catalogs. Every such change is listed here, so an update from
  the registry does not lose it:
  - `button.tsx`: the variant `cta`, and the classes of `default`, `destructive`, `outline`
    and `secondary`.
  - `card.tsx`: the padding of `CardHeader` and the size of `CardTitle`.
- Anything else (a wrapper, a layout, a component with project logic) goes in the other folders
  of `app/components/`.
- A component nothing imports is removed, with its Radix package.

A generated file cannot read the catalogs. A dialog uses `AppDialogContent`
(`app/components/common/`) instead of the `DialogContent` of `ui/dialog.tsx`:
same markup, with the label of the close button taken from `common.dialog.close`.
