# Frontend rules (`client/`)

## Calling the API

- One API client. Calls go through the two axios clients of `client/utils/api.ts` (`apiClient`, and
  `apiFlatClient` for the routes of the user's flat), which add the token and refresh it. No
  `fetch` or bare `axios` call in a component or a context.
- One function per call, in `client/api/services/<resource>Service.ts`, typed with the types
  of `client/types/`. Components call these functions, not the clients.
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

- A page or a component loads its data with `useLoad(fetcher)` (`client/utils/useLoad.ts`), which
  returns `{ data, setData, isLoading, error }`. No `useEffect` with a `didMountRef` guard and a
  `try / catch / finally` in a page. Options: `enabled` (wait for a user or a flat), `key` (load
  again when it changes).
- While it loads, or when the load failed, the page shows
  `<PageStatus isLoading={isLoading} error={error} />`.
- The error of a form or of an action is `<ErrorMessage error={error} />`. No hand-written
  `<p role="alert">{tErrors(error)}</p>`: the two components, in
  `app/components/customsComponents/common/`, are the only places that show an error key, and
  the only ones that decide how it looks.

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
  where the answer itself has a meaning (`fetchChecklist` and its 404, `login`, `createAccount`)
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
- A test renders a component with `renderWithIntl` (`client/__test__/helpers/render.tsx`).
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
- Anything else (a wrapper, a layout, a component with project logic) goes in
  `app/components/customsComponents/`.
- A component nothing imports is removed, with its Radix package.

A generated file cannot read the catalogs. A dialog uses `AppDialogContent`
(`app/components/customsComponents/common/`) instead of the `DialogContent` of `ui/dialog.tsx`:
same markup, with the label of the close button taken from `common.dialog.close`.
