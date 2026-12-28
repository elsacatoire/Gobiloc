# Clean-code and architecture audit, December 2026

- **Issue**: [#199](https://github.com/elsacatoire/Gobiloc/issues/199).
- **Commit read**: `main` at `ee5ff15` (27/12/2026). Every `path:line` below is at that commit.
- **Scope**: `client/`, `server/`, `e2e/`, `docs/`, the READMEs and the AI setup (`.claude/`,
  `CLAUDE.md`).
- **Subject**: maintainability only. Write things once, clear names, one way to do each thing.
  Not a functional review and not a security review.
- **Out of scope**: colours, spacing, theming and the design system. They belong to
  [#203](https://github.com/elsacatoire/Gobiloc/issues/203); this page only points to it.

## Summary

The five things that cost the most today:

1. **Each client page writes its own data loading.** Seven files repeat the same block: a
   `useEffect`, a `didMountRef` guard, `isLoading`, `error`, `try / catch / finally`, then the
   same two lines to show "loading" and the error (C1, C5). One hook and two small components
   replace them.
2. **The browser session has four owners.** `AuthContext.tsx`, `authUtils.ts`, `api.ts` and the
   home page all read or write `localStorage`, with the key names typed 21 times. The context
   also keeps state nobody reads, and login and registration bypass the service layer that the
   frontend rules require (C2).
3. **The client types no longer match the API.** Seven of the eight type files describe a
   field the API does not send, or send a field the API ignores, down to a flat id hard-coded
   to `1`. Nothing checks them (C3).
4. **Names and folders follow several conventions at once.** The same thing is a `todo`, a
   `checklist` and a `list`; six component files export a component with another name; shared
   components live in a page folder (C6).
5. **Docs and AI instructions repeat each other and have started to disagree.** The list of
   checks is written in eight places and three are already wrong; the roadmap, one design page
   and one skill describe a state of the code that is gone (D1 to D3, A1).

The server is in better shape than the client. Its main cost is in the tests, where every file
builds its own users and flats (S1).

## Method

- Full read of the client sources (pages, components, services, utils, context, types, test
  helpers), the server sources (models, serializers, views, permissions, URLs, test layout),
  `e2e/`, `docs/`, the READMEs, `CLAUDE.md` and `.claude/`. The generated shadcn components
  (`client/app/components/ui/`) and the interface texts were not reviewed.
- Counts come from `grep` over the tracked files. A count is the number of matching lines.
- Nothing was run: dependencies were not installed for this audit. "Not used" means "no
  reference found by `grep`", not "proved by a tool". Section [Not verified](#not-verified)
  lists what follows from that.
- The state of GitHub issues was read with `gh issue list` on 27/12/2026.
- Each finding separates the **fact** (read or counted) from the **opinion** (what to do).
- **Severity** is the maintenance cost: **high** = paid at almost every change in the area,
  **medium** = paid regularly or misleading for a newcomer, **low** = small, fix when passing.

## Findings

### Client

#### C1. Seven copies of the same data-loading block (high)

Fact. These files each declare `didMountRef = useRef(false)`, a loading flag, an error state
and an effect that calls a service in `try / catch / finally`:

| File | Guard | Loads |
|---|---|---|
| `client/app/page.tsx:31-75` | `didMountRef` | lists and flat |
| `client/app/list/page.tsx:25-51` | `didMountRef` | lists |
| `client/app/list/[listId]/page.tsx:43-70` | `didMountRef` | one list |
| `client/app/expense/page.tsx:23-51` | `didMountRef` | budget |
| `client/app/profile/page.tsx:40-63` | `didMountRef` | user |
| `client/app/flatmate/[id]/page.tsx:32-50` | `didMountRef` | flat |
| `client/app/profile/components/FlatshareDetails.tsx:17-34` | `didMountRef` | flat |

The copies have drifted. `page.tsx` and `list/page.tsx` set the guard twice (`page.tsx:37` and
`:73`, `list/page.tsx:29` and `:50`). Three of them check `Array.isArray` on an answer the
service already typed (`page.tsx:43`, `list/page.tsx:33`, `profile/page.tsx:51`). The flat is
fetched by four different callers (`page.tsx:41`, `flatmate/[id]/page.tsx:41`,
`FlatshareDetails.tsx:24`, `AuthContext.tsx:51` and `:96`), so the profile page asks for it
twice on one load.

Cost. A change to the pattern (a retry, a reload after an edit, an abort on unmount) is seven
edits, and each new page copies one of the seven.

Opinion. One hook, for example `useLoad(fetcher)`, returning `{ data, isLoading, error,
reload }`, with the guard inside. The pages keep only what is theirs.

#### C2. The session is spread over four modules (high)

Fact.

- `localStorage` is touched in four files: `client/context/AuthContext.tsx` (13 lines),
  `client/utils/auth/authUtils.ts` (6), `client/utils/api.ts:25` and `client/app/page.tsx:62`.
  The keys `"authTokens"`, `"user"` and `"flatmates"` are string literals each time.
- "Remove the session" is written four times: `authUtils.ts:28-30`, `AuthContext.tsx:110-111`,
  `:116-117` and `:215-217`.
- State that nothing reads:
  - `flatshare` in the context (`AuthContext.tsx:22`, `:43`, `:49-56`, `:96-98`, `:224`). No
    component takes it from the context, and `useAuth` does not expose it
    (`client/utils/auth/useAuth.ts:5-15`). It still costs one request per page load.
  - the `flatmates` key: written at `page.tsx:62`, removed in three places, never read.
  - `curentUserId` (11 occurrences, with a typo): always equal to `user.user_id`, set on the
    same lines (`AuthContext.tsx:93-94`, `:152-153`). One reader, `ExpenseForm.tsx:33`.
- Two ways to reach the context: `useAuth()` and `useContext(AuthContext)` (4 files). The
  profile page uses both on consecutive lines (`client/app/profile/page.tsx:37-38`), because
  `useAuth` does not return `login`.
- `.claude/rules/frontend.md` says "No `fetch` or bare `axios` call in a component or a
  context" and "Components call these functions, not the clients". Two places do otherwise:
  login uses `fetch` and reads the status itself (`AuthContext.tsx:132-148`), and the
  registration form posts with `apiClient` (`RegisterCard.tsx:92` and `:102`).
- `/user/` answers a list of one user, so callers write `[0]` in six places
  (`AuthContext.tsx:65`, `:176-178`, `profile/page.tsx:52`, `:68`).

Cost. `AuthContext.tsx` is the second largest application file of the client (237 lines) and the
hardest to change safely: a new stored value or a new way to end the session has to be
repeated by hand in each module.

Opinion. One `session` module owns the keys and the read, write and clear functions. Login,
registration and logout become functions of `client/api/services/`. `fetchCurrentUser` returns
one user. The context keeps `user`, `isReady`, `login`, `logout`, `refresh`, and `useAuth` is
the only door to it.

#### C3. Client types and payloads have drifted from the API (high)

Fact. Compared with the serializers of `server/api/serializers/`:

| Client | Says | API |
|---|---|---|
| `client/types/ChecklistType.ts:5` | `flat_share_id` | not in `TodoSerializer.fields` (`todo_serializer.py:16`) |
| `client/types/ChecklistType.ts:13`, `ListForm.tsx:50`, `CreateChecklist.tsx:36` | sends `flat_share`, hard-coded to `1` | no such field: ignored |
| `client/api/services/taskService.ts:33` | sends `todo` | read-only (`task_serializer.py:14`): ignored |
| `client/types/ExpenseType.ts:13`, `ExpenseForm.tsx:51` | sends `budget` | read-only (`expense_serializer.py:28`): ignored |
| `client/types/ExpenseType.ts:5` | `date: Date` | a JSON string; the code wraps it in `new Date()` again |
| `client/types/FlatType.ts:28` | `inivited_by` | `invited_by`, plus `expires_at`, which the type lacks (`invitation_serializer.py:15`) |
| `client/types/UserType.ts:77` | `user_id: number` | never sent (`docs/api.md`, "Users": "The user `id` is not in the response") |
| `client/types/FlatType.ts:23` | `description: string` | nullable (`flat_share_model.py:17`) |
| `client/types/BudgetType.ts:9` | `currency: string` | one of `Currency` (`client/utils/currency.ts:21`) |

Also: `TaskDTO` (`client/types/TaskType.ts:8`) has no user, and `acceptFlatInvite` returns a
`message` nobody reads (`flatInviteService.ts:22`).

Lists kept by hand on both sides. Two have a test that compares them (currencies:
`client/__test__/currency.test.ts`; error codes: `client/__test__/apiErrorCodes.test.ts`). Six
have none: avatars (`client/utils/avatar.ts:3` and `user_model.py:9`), diets, allergens and
statuses (`client/types/UserType.ts:5-35` and `user_model.py:18-52`), languages and writing
styles (`client/i18n/config.ts` and `user_model.py:12-15`).

Checklist categories are a seventh case, without a server list at all: the client maps ids 1
to 5 to names (`client/app/enums/ChecklistCategoryEnum.ts:11-17`) and no migration or seed
creates those rows (`docs/getting-started.md:117-119` says so).

Cost. The types are what a developer reads to know the API. A wrong type is worse than none,
and TypeScript cannot see the gap because answers are `any` (`response.data`).

Opinion. Fix the types and stop sending ignored fields. Give the six lists the same parity
test the currencies have. Categories need a decision (see issue 3).

#### C4. Nineteen hand-written `try / catch` blocks in the services (medium)

Fact. `client/api/services/` holds 22 calls. Three go through a helper, `handleRequest`, which
is private to `taskService.ts:5-15`. The other 19 repeat `try { … return response.data }
catch (error) { throw new AppError(…) }`. In 13 of them the caught `error` is not used.

The frontend rule gives one form, `throw new AppError(apiErrorKey(error) ?? "<fallbackKey>")`.
Six calls follow it. Thirteen throw a fixed key and drop the code of the API (all five of
`checklistService.ts` among them), and so does the helper of `taskService.ts`.

Three components then replace the key of the service with their own, so the key of the
service is never shown: `list/page.tsx:64` (`listDeleteFailed`, service: `todoDeleteFailed`),
`ListForm.tsx:57` (`listCreateFailed`, service: `createFailed`), `FlatshareDetails.tsx:28`
(`flatDetailsFailed`, service: `flatFetchFailed`).

`updateProfile` and `saveProfileDetails` are the same `PATCH /user/<id>/` with the same
fallback (`userService.ts:26-50`).

Opinion. Export one `request(promise, fallbackKey)` helper that always tries `apiErrorKey`
first. Components always show `handleError(error)`. Remove the keys that become unused.

#### C5. The same interface pieces are rebuilt in place (medium)

Fact.

| Piece | Copies | Where |
|---|---|---|
| Error line `<p className="text-red-…" role="alert">{tErrors(error)}</p>` | 15, in 4 class variants, 2 without `role="alert"` (`JoinFlatCard.tsx:59`, `list/page.tsx:77`) | 14 files |
| Page error `tCommon("errorMessage", { message: tErrors(error) })` | 7 | six of the files of C1 and `FlatNewsCard.tsx:32` |
| Page loading `<p>{tCommon("loading")}</p>` | 7 | same |
| Native `<select>` with a pasted class string | 6 (3 class strings) | `BudgetCurrency.tsx:68`, `CreateFlatCard.tsx:84`, `LanguageSwitch.tsx:52`, `WritingStyleSwitch.tsx:63`, `ProfileItemsFields.tsx:147`, `ProfileDetailsCard.tsx:157` |
| shadcn `<Select>` | 1 | `ListForm.tsx:68` |
| Native checkbox against shadcn `<Checkbox>` | 1 against 3 | `RegisterCard.tsx:220` |
| `window.confirm` | 4 | `profile/page.tsx:78`, `:92`, `list/page.tsx:55`, `list/[listId]/page.tsx:128`; a `Dialog` component exists |
| Currency `<select>` with its options | 2 | `CreateFlatCard.tsx:84-99`, `BudgetCurrency.tsx:68-81` |
| Menu entries `menuItems` | 2, identical | `Navbar.tsx:10-14`, `NavbarHeaderDesktop.tsx:13-17` |
| Settings switch | 2 near-twins | `LanguageSwitch.tsx` (72 lines) and `WritingStyleSwitch.tsx` (84): 38 lines differ once the names are aligned; their two tests differ by 65 lines out of 104 and 119 |
| Date formatting | 2 | `client/utils/formatDate.ts` and a local `formatDate` in `ExpenseList.tsx:22-30` |
| Sort lists by `updateDate` | 2 | `page.tsx:44-48`, `list/page.tsx:34-38` |
| `selectClass` constant | 2 | `ProfileItemsFields.tsx:32`, `ProfileDetailsCard.tsx:31` |

Cost. The interface is inconsistent for the user (two kinds of select, alerts announced or
not) and every visual decision of #203 will have to be applied 6 to 15 times.

Opinion. Shared components: `ErrorMessage`, `PageStatus` (loading and error of a page),
`SelectField`, `CurrencySelect`, `ConfirmDialog`, one `menuItems` module. Choosing between the
native select and the shadcn one is a design decision: it goes with #203.

#### C6. Names and folders (medium)

Fact.

- One thing, three names. Server and routes: `todo`. Client types and services: `checklist`.
  Client routes, folder and several components: `list` (`app/list/`, `ListForm.tsx`,
  `CreateList`). The lexicon (`.claude/rules/lexicon.md:18`) fixes the word of the interface
  ("list") and calls the two others "words of the code", without choosing one.
- The budget page is `app/expense/`, at `/expense`, with the texts in the `budget` namespace.
- Six files export a component under another name: `ListForm.tsx` → `ChecklistForm`,
  `CreateChecklist.tsx` → `CreateList`, `TableTasks.tsx` → `TaskTable`, `EditProfile.tsx` →
  `EditUserProfile`, `Navbar.tsx` → `NavigationBar`, `NavbarHeaderDesktop.tsx` →
  `NavBarDesktop`. Two pages are both called `LandingPage` (`app/page.tsx:20`,
  `app/login/page.tsx:13`) and two are both `ChecklistPage` (`app/list/page.tsx:17`,
  `app/list/[listId]/page.tsx:27`). The props of `FlatmatesBalance` are named
  `ExpenseSummaryProps` (`FlatmatesBalance.tsx:13`).
- `customsComponents` is a misspelling that appears in every import of a shared component.
- Shared components live in a page folder: `app/profile/components/Avatar.tsx` is imported by
  5 files outside the profile, and `ProfileItemsFields.tsx` by the registration form.
- Helpers are in four places: `client/utils/`, `client/app/lib/utils.ts`, `client/app/enums/`,
  `client/api/` (`handleError.ts`, `apiError.ts`).
- Mixed styles, none enforced: 16 imports that climb two folders (`../..`) in 8 files, and
  more that climb one, next to the `@/` alias;
  25 `React.FC` components next to function declarations; 11 named exports next to default
  exports for components.
- `client/components.json:15-16` points the shadcn CLI to `@/components` and `@/lib/utils`,
  which do not exist. `.claude/rules/lessons/nextjs.md` records the manual move to do after
  each `shadcn add`.

Cost. Finding a component by name fails one time in six, and each new file has to pick a
convention.

Opinion. One convention, written in `.claude/rules/frontend.md`: file name = component name,
`@/` imports, shared components under `app/components/`, one word in code for the list. Fix
the aliases of `components.json` so the lesson can go.

#### C7. Dead code and leftovers (low)

Fact. No reference found for, or no way to reach:

- `client/app/list/page.tsx:77`: an error line after the early return of line 70.
- `client/app/messages/page.tsx:13-15`: `if (!context)` on a context that has a default
  value; with it, the text `errors.contextMissing`.
- `emptyChecklist` and `errorChecklist` (`client/types/ChecklistType.ts:18-34`): placeholder
  objects with texts in them ("emptyList not uploaded"), used once each in
  `list/[listId]/page.tsx:32` and `:151`, where `null` would do.
- `client/api/services/userService.ts:8`: a commented-out line.
- `client/app/components/ui/toggle.tsx` and `toggle-group.tsx`: no importer, with the packages
  `@radix-ui/react-toggle` and `@radix-ui/react-toggle-group` (`client/package.json`).
- `ListForm.tsx:88` changes the case of a text in code, which `.claude/rules/writing.md`
  forbids ("Do not change the case of a text in the code").
- `console.error` as the only handling of a failure: `FlatmatesBalance.tsx:38`,
  `AuthContext.tsx:54`, `:188`. The frontend rule says an error reaches the user.

The dead session state is in C2.

#### C8. Jest tests repeat their mocks and fixtures (low)

Fact. `client/__test__/helpers/` has six helpers, which is good. What is still copied:

- `jest.mock("next/navigation", …)` in 7 test files and `jest.mock("@/utils/auth/useAuth", …)`
  in 5, each with its own shape.
- A user named `jane` is built inline in 7 test files, flatmates in 2, expenses in 2. There
  is no fixtures folder.
- `@testing-library/jest-dom` is imported in 15 test files; `jest.config.ts` has no setup
  file.

Opinion. `__test__/fixtures/` with one builder per type (`aUser()`, `aFlatmate()`,
`anExpense()`), typed with the types of C3, so a type change breaks one file. A Jest setup
file for jest-dom and the `ResizeObserver` stub.

### Server

#### S1. Every test file builds its own users and flats (medium)

Fact.

- `create_user(` appears 36 times in 21 files; `FlatShare.objects.create(` 31 times in 21
  files. Six test classes define a private `_user` helper with three different signatures
  (`test_flatmate_profile.py:35`, `test_leave_and_delete.py:26`,
  `test_users_with_expenses.py:24`, `test_flat_isolation.py:77`,
  `test_expense_and_task_rules.py:28`, `test_invitation_rules.py:20`).
- `server/api/tests/helpers.py` exists and holds only two helpers about error bodies.
- Two ways to log in: `force_authenticate` (16 files) and a real JWT in the header (3 files).
  Two base classes: `APITestCase` (22 classes) and `TestCase` (9).
- Two layouts side by side: folders by subject (`authentication/`, `flat_share/`,
  `invitation/`, `profile/`, `todo/`) and folders by layer (`models/`, `serializers/`,
  `views/`). `.claude/rules/backend.md` says "by subject". The flat isolation test, the most
  important one, is in `views/`.
- `server/api/tests/flat_share/test_view.py` is commented out from the first line to the last
  (53 of 53).

Opinion. Add `make_flat()`, `make_user(flat=…)`, `make_budget()` to `helpers.py` and use them.
Move the three layer folders into subject folders. Delete the commented file.

#### S2. Business rules live in view modules (medium)

Fact.

- `INVITATION_LIFETIME` is defined in `server/api/views/invitation_view.py:22`. The serializer
  needs it and imports it inside a method to avoid a circular import
  (`invitation_serializer.py:18-19`, with the comment "Imported here: the view module imports
  this serializer").
- `delete_flat_if_empty` is defined in `flat_share_view.py:23-26` and imported by another view
  (`user_view.py:15`).
- "The user already has a flat" is tested two ways: a query (`flat_share_view.py:35`) and the
  attribute (`invitation_view.py:65`).
- `FlatShareViewSet.perform_update` (`flat_share_view.py:65-72`) calls `get_object()` a second
  time and raises `NOT_FLAT_MEMBER`. `get_queryset` (`:62-63`) already limits the view to the
  flats of the user, so a non-member gets 404 before reaching it. No test expects this branch
  (the two tests on `not_flat_member` are about other routes).

Opinion. Move the lifetime to `invitation_model.py` (an `expires_at` property removes the
import), `delete_flat_if_empty` to `flat_share_model.py`, and drop the unreachable check.

#### S3. Leftovers from the first version (low)

Fact.

- 23 header comments that repeat the file path or say `# DTO`, `# Controller`
  (`grep -rn "^# api/\|^# DTO\|^# Controller" server/api`).
- Docstrings that describe an older model: `user_model.py:60-76` (says `first_name` and
  `last_name` are required and lists none of the profile fields), `task_model.py:8-17`,
  `todo_model.py:14-25`, `category_model.py:7-12`.
- Fields with no reader outside their model and the migrations: `User.phone`,
  `User.date_updated`, `Task.update_date`. `first_name` and `last_name` are written by
  `seed_demo` only.
- Naming: `Todo.updateDate` in camelCase next to `Task.update_date`; `Expense.user` has
  `related_name="users"` (`expense_model.py:19`), which needs a comment where it is used
  (`flat_share_view.py:93-94`); `MyTokenObtainPairSerializer` and `MyTokenObtainPairView`
  (`token_view.py`).
- `server/gobiloc/urls.py:25-46` creates three nested routers on the same `flat` prefix where
  one would do, with a comment per line that repeats the code.
- `server/api/views/__init__.py` re-exports one view of eight.

Opinion. `updateDate` and the route names (`create-invite`, `users_with_expenses`) are part of
the API: renaming them is not worth a breaking change. The rest is internal and cheap.

### End-to-end test

#### E1. `e2e/` is outside every check (low)

Fact. `e2e/` has its own `package.json` with one script, `test`. It has no `tsconfig.json`,
and Biome and ESLint run from `client/` only, so `make check` neither type-checks nor formats
`e2e/tests/smoke.spec.ts` and `e2e/playwright.config.ts`. The CI job `docker` runs the test
itself.

Opinion. Small today (150 lines). Add a `typecheck` script and a Biome run when a second spec
arrives.

### Documentation

#### D1. The list of checks and commands is written in eight places (medium)

Fact. `client/package.json` (`check`), `.github/workflows/ci.yml`, `README.md` ("Commands"),
`docs/getting-started.md` ("Commands", three tables), `docs/deployment.md` ("CI"), `CLAUDE.md`
("Commands"), `.claude/rules/frontend.md` ("Checks") and `.claude/skills/check/SKILL.md`.
`make help` and `make -C server help` print the same lists from the Makefiles.

Three copies are already wrong: they leave out `i18n:check`, which `npm run check` and CI run
(`README.md`, row "`npm --prefix client run check`"; `docs/getting-started.md`, client table,
row `check`, and no row for `i18n:check`; `docs/deployment.md:30`). The backend table of
`docs/getting-started.md` lacks `error-codes` and `audit`, and the root table lacks `e2e`.

Opinion. The Makefiles and `package.json` are the source. Docs name the entry points
(`make check`, `make dev`, `make help`) and stop copying the tables.

#### D2. Three maps of the repository (medium)

Fact. `CLAUDE.md` ("Map"), `README.md` ("Layout") and `docs/getting-started.md` ("Where things
are") each list the folders. The longest, in `getting-started.md`, is behind: no
`customsComponents/settings/`, no `server/api/tests/profile/`, no `/flatmate/<id>` page, no
`client/i18n/`, `client/scripts/`, `client/utils/currency.ts`, `server/api/errors.py`, no
`export_error_codes` command. `CLAUDE.md` has most of these and lacks `client/context/` and
`client/types/`.

Opinion. Keep one detailed map (`docs/getting-started.md`) and make the two others short
pointers to it.

#### D3. Pages that describe a state that is gone (medium)

Fact.

| Where | Says | Now |
|---|---|---|
| `docs/roadmap.md:16` | "Profile: Partly: display only" | the profile is edited (`EditProfile.tsx`, `ProfileDetailsCard.tsx`); `README.md` says "Works" |
| `docs/roadmap.md:21-33` | "First: repair what exists", 33 tickets to do | 31 of the 33 issues (#81 to #113) are closed; #110 and #111 remain |
| `docs/design/inclusive-writing.md:3-4` | "Status: proposal… Nothing described here is built yet" | #169 and #176 to #184 are closed; the switch, the overlay and the error codes are in the code |
| `docs/README.md` (index) | the same page as a "proposal", and "Follow the 33 tickets" | same |
| `docs/getting-started.md:124-125` | "The client has other known bugs… listed in the audit" | the audit describes commit `0b7b61a` |
| `docs/architecture.md:243`, `:249` | `loginUser` | the function is `login` (`AuthContext.tsx:23`) |
| `docs/architecture.md` ("On the client") | "The home page also stores the list of flatmates" | true, and nothing reads it (C2) |

The feature table exists twice (`README.md`, "What works, what is planned";
`docs/roadmap.md`, "What exists today") and the two disagree on the profile.

#### D4. The first audit and its plan (low)

Fact. `docs/audit/AUDIT.md` and `docs/audit/PLAN.md` describe `main` at `0b7b61a` and say so
in a banner. `PLAN.md` still shows 51 unticked checkboxes and none ticked, for work that is
done except #110 and #111. Six pages link to them, and three of those links send the reader
there for current bugs or limits (`docs/getting-started.md:124-125`, `docs/roadmap.md:17-18`,
`docs/architecture.md`, "Current limits").

Opinion. Keep both as a record: they explain why the permission class and the error handler
exist. Rename them with their date (`2026-12-security-and-upgrade.md`, `…-plan.md`), add one
line "closed on <date>; open: #110, #111", and remove the links that send a reader there for
current bugs.

#### D5. Files nobody maintains (low)

Fact.

- `api-test/GobiLocAPI-CI-TESTS.postman_collection.json` (1 129 lines): its 11 URLs are of the
  form `localhost:8000/api/todo/…`, without `v1` and without the flat in the path. No route
  answers them. CI does not run it despite its name, and `docs/api.md:872` says it "was not
  checked against this page".
- `DiagrammeBDD.drawio`: `README.md` describes it as "An old draw.io file, not the Gobiloc
  model".
- `docker/postgres/` (compose, Dockerfile, README), `client/compose.yaml` and
  `server/compose.yaml` define services that the root `compose.yaml` defines again. They date
  from 2024 and 2025. Whether they stay is part of #110: not proposed here.

Opinion. Delete the first two.

### AI setup (`.claude/`, `CLAUDE.md`)

#### A1. The `new-endpoint` skill writes code against the rules (medium)

Fact. Step 10 of `.claude/skills/new-endpoint/SKILL.md:57-60` says the client service "throws
an `Error` with a message the screen can show". Since #181 and #182 the rule is the opposite:
an `AppError` with a key, from `apiErrorKey` (`.claude/rules/frontend.md`, "Errors"). The
skill also has no step for a new error code (`ErrorCode`, `make -C server error-codes`,
`apiErrorKeys`, `docs/api.md`), for the texts in both languages, or for the client type.

#### A2. No rule on how the client is organised (medium)

Fact. `.claude/rules/frontend.md` covers API calls, errors, texts and checks. It says nothing
on where a component goes, how it is named, how a page loads data or how it shows an error.
These are the subjects of C1, C5 and C6. `.claude/rules/backend.md` has the equivalent
section ("How the code is organised").

Opinion. Add the section once the refactors of C1 to C6 have fixed the patterns, so the rule
describes code that exists.

#### A3. Rules that no tool checks (low)

Fact. "No `fetch` or bare `axios` call in a component or a context" and "Components call these
functions, not the clients" are broken in two files (C2). `client/eslint.config.mjs` only
spreads the Next.js preset; Biome runs its recommended set.

Opinion. Two ESLint restrictions make the rule mechanical: `@/utils/api` importable from
`api/services/` only, and no global `fetch` in `app/` and `context/`.

#### A4. Smaller points (low)

Fact.

- `.claude/settings.json` pre-approves the check commands but not
  `npm --prefix client run i18n:check`, which the `/check` skill runs, nor
  `make -C server error-codes` and `make e2e`.
- "`get_queryset` is not called on `create`" is explained in six files (`CLAUDE.md`,
  `rules/backend.md`, `rules/lessons/django.md`, the skills `new-endpoint` and `access-probe`,
  `docs/architecture.md`). It is the core rule, so some repetition is wanted. Two lessons of
  `lessons/django.md` are now plain rules of `backend.md` (the `get_queryset` one and the
  `DEBUG` cast, which describes a bug fixed by #89).
- `client/AGENTS.md` is written by `next dev` and tells agents to read the Next.js docs in
  `node_modules`. `CLAUDE.md` does not mention it.
- No skill covers the client side (a new page or component), where most of the recent work
  happened.

Opinion. Add the three commands to the allow list. Prune the two lessons. A client skill is
worth writing after A2, not before.

### Styling

Not reviewed here. C5 counts class strings only to show duplication; which colours, which
select and which error style to keep is the subject of #203.

## In good shape

- **Server structure.** One file per model, serializer and view; one permission class for the
  flat; one error handler and one list of codes, with a test on each side.
- **i18n.** One provider, catalogs checked against each other and against the code, written
  rules and a lexicon.
- **Scripts.** `make check` and `npm run check` are the single entry points and CI calls the
  same scripts.
- **Client helpers that already exist once**: `formatAmount`, `computeBalance`, `handleError`,
  `apiErrorKey`, `avatarSrc`, `renderWithIntl`. The refactors above extend this habit.
- **Suppressions are rare and explained**: 6 `eslint-disable` or `biome-ignore` in the client,
  each with its reason; no `any`, no `@ts-ignore`.
- **File sizes.** The largest application source file is 276 lines (`RegisterCard.tsx`). Nothing needs
  splitting for its size alone.
- **Skills** `check`, `access-probe`, `dev-up` and `review-writing` match the code.

## Proposed order of work

1. Clean first, so later diffs are smaller: docs (issue 1), dead code (issue 2).
2. Fix the contract: types and payloads (issue 3).
3. Refactor the client from the bottom up: session (4), services (5), page loading and
   messages (6), form controls (7).
4. Rename and move once the code has settled (8), then the test fixtures (9).
5. Server, at any time, in parallel with the client work (10, 11).
6. Last, write the patterns into the AI setup and enforce them (12).

## Proposed issues

Twelve issues, each one pull request. They are not created on GitHub.

### 1. Docs describe the current code, each fact in one place

**Why.** Eight copies of the command list, three maps, a roadmap and a design page that
describe a past state (D1 to D5). A newcomer cannot tell which page to trust.

**What.** Docs point to the Makefiles instead of copying them; one detailed map; statuses
updated; the first audit kept as a dated record; dead files removed.

**Done when**
- [ ] `README.md`, `docs/getting-started.md`, `docs/deployment.md` and `CLAUDE.md` name the
      entry points (`make check`, `make dev`, `make help`) and no longer list each check.
- [ ] One detailed folder map remains (`docs/getting-started.md`), up to date; `README.md` and
      `CLAUDE.md` link to it.
- [ ] One feature table remains; `docs/roadmap.md` no longer says the profile is display-only
      or that the 33 tickets are ahead.
- [ ] `docs/design/inclusive-writing.md` says it is built, with the issues that did it.
- [ ] `docs/audit/AUDIT.md` and `PLAN.md` are renamed with their date and marked closed, with
      #110 and #111 named as what remains; links in `docs/` and `README.md` follow.
- [ ] `docs/architecture.md` names `login`, not `loginUser`.
- [ ] `api-test/` and `DiagrammeBDD.drawio` are deleted, with their lines in the docs.

**Notes.** Independent. Does not touch `docker/`, `client/compose.yaml` or
`server/compose.yaml` (#110). Size S.

### 2. No dead code left in client and server

**Why.** Unused state, unreachable branches and commented code are read and maintained for
nothing (C2, C7, S1, S3).

**What.** Remove what has no reader. No behaviour change.

**Done when**
- [ ] Client: `flatshare` state and its fetches are gone from `AuthContext.tsx`; the
      `flatmates` key is no longer written or removed; `curentUserId` is replaced by
      `user.user_id`; `emptyChecklist`, `errorChecklist`, `TaskDTO`, the unreachable lines of
      `list/page.tsx:77` and `messages/page.tsx:13-15`, the commented line of `userService.ts`
      and the text `errors.contextMissing` are removed.
- [ ] Client: `ui/toggle.tsx`, `ui/toggle-group.tsx` and their two packages are removed.
- [ ] Server: `tests/flat_share/test_view.py` is deleted; the 23 header comments are removed;
      the docstrings of the four models describe the current fields or are removed; the
      unreachable check of `FlatShareViewSet.perform_update` is removed.
- [ ] `docs/architecture.md` no longer mentions the `flatmates` key.
- [ ] `make check` passes.

**Notes.** Removing `User.phone`, `User.date_updated` and `Task.update_date` needs a migration:
ask the product owner first, or leave them. Files: `client/context/AuthContext.tsx`,
`client/app/page.tsx`, `client/utils/auth/`, `client/types/ChecklistType.ts`,
`client/app/list/`, `server/api/models/`, `server/api/views/flat_share_view.py`. Size S.

### 3. Client types say what the API sends and accepts

**Why.** Seven type files are wrong and three calls send fields the API ignores, one of them a
flat id fixed to `1` (C3).

**What.** The types of `client/types/` match the serializers; requests send only accepted
fields; the lists shared with the server are compared by a test.

**Done when**
- [ ] Each row of the table of C3 is fixed.
- [ ] `ChecklistForm` has no `flatShareId` prop and no request carries `flat_share`, `todo` or
      `budget` in its body.
- [ ] A Jest test compares avatars, diets, allergens, statuses, languages and writing styles
      with `server/api/models/user_model.py`, like `currency.test.ts` does.
- [ ] Checklist categories have one documented source: a data migration that creates the five
      rows, or a `choices` field in place of the table.

**Notes.** The category choice is a decision for the product owner (it changes the model).
`docs/api.md` follows if a shape changes. Size M.

### 4. One module owns the browser session

**Why.** Four modules read and write `localStorage`, "end the session" is written four times,
and login and registration bypass the service layer (C2).

**What.** A `session` module holds the keys and the read, save and clear functions. Login,
registration and logout are services. `useAuth` is the only way to the context.

**Done when**
- [ ] `localStorage` and the key names appear in one source file.
- [ ] `AuthContext.tsx` has no `fetch`; `RegisterCard.tsx` does not import `@/utils/api`.
- [ ] `fetchCurrentUser` returns one `UserType`; no caller writes `[0]`.
- [ ] No component calls `useContext(AuthContext)`; `useAuth` returns `login`.
- [ ] The tests of `AuthContext`, `api`, `authUtils` and `RegisterCard` pass, adapted.

**Notes.** After issue 2. Files: `client/context/AuthContext.tsx`, `client/utils/auth/`,
`client/utils/api.ts`, `client/api/services/`, `RegisterCard.tsx`, `login/user/page.tsx`,
`profile/page.tsx`. Size M.

### 5. Service calls share one helper and one rule for error keys

**Why.** Nineteen copies of the same `try / catch`, thirteen of which drop the code of the API,
and three components that replace the key the service chose (C4).

**What.** One exported helper wraps a request and throws `AppError(apiErrorKey(error) ??
fallback)`. Components show `handleError(error)`.

**Done when**
- [ ] No `try / catch` remains in `client/api/services/` except where a status has a meaning
      (`fetchChecklist` and its 404).
- [ ] Every service tries the API code before its fallback key.
- [ ] `updateProfile` and `saveProfileDetails` are one function.
- [ ] No component sets an error key in a `catch` that received an `AppError`.
- [ ] Error keys that are no longer read are removed from both languages (`i18n:check` passes).

**Notes.** Independent of issue 4, easier after it. Size S.

### 6. Pages load data through one hook and show status through shared components

**Why.** Seven copies of the loading block and of its two status lines; fifteen copies of the
error line, two without `role="alert"` (C1, C5).

**What.** A `useLoad` hook; `PageStatus` for a page that loads or failed; `ErrorMessage` for
the error of a form or an action.

**Done when**
- [ ] No `didMountRef` remains in `client/app/`.
- [ ] The seven files of C1 use the hook.
- [ ] Every error shown to the user goes through `ErrorMessage` or `PageStatus`, with
      `role="alert"`.
- [ ] `FlatmatesBalance` shows its loading error instead of logging it.
- [ ] The hook and the two components have tests.

**Notes.** After issue 5. The look of `ErrorMessage` (which red, which size) is decided in
#203: keep the most common variant for now. Size M.

### 7. Forms use the same controls and confirmations everywhere

**Why.** Six native selects and one shadcn select, two checkbox kinds, four `window.confirm`,
two copies of the currency select and of the menu, two near-twin switches (C5).

**What.** `SelectField`, `CurrencySelect`, `ConfirmDialog`, one shared base for the language
and writing-style switches, one `menuItems` module, one `formatDate`.

**Done when**
- [ ] One select component is used by the seven places of C5; the class string exists once.
- [ ] The consent box of the registration form uses `Checkbox`.
- [ ] No `window.confirm` remains; the four confirmations use `ConfirmDialog`.
- [ ] `CreateFlatCard` and `BudgetCurrency` share `CurrencySelect`.
- [ ] `Navbar` and `NavbarHeaderDesktop` import the same `menuItems`.
- [ ] `ExpenseList` uses `client/utils/formatDate.ts`.
- [ ] The end-to-end test passes.

**Notes.** Native or shadcn select: decide with #203 before starting. Can be split in two
pull requests (selects and checkbox; confirmations and the rest). Size M.

### 8. Client files, folders and names follow one convention

**Why.** A file does not tell which component it holds, shared components sit in a page
folder, and three names are used for the list (C6).

**What.** Mechanical renames and moves, no behaviour change.

**Done when**
- [ ] Each component file is named after the component it exports; no two pages share a
      component name.
- [ ] `customsComponents/` is renamed; `Avatar` and `ProfileItemsFields` are under the shared
      components.
- [ ] Client code uses one word for the list in file, type and function names.
- [ ] Imports use `@/` (no `../..`).
- [ ] `client/components.json` aliases point to `app/components` and `app/lib/utils`; the
      matching lesson of `lessons/nextjs.md` is removed.
- [ ] `docs/getting-started.md` and `docs/roadmap.md` name the new paths.

**Notes.** Questions for the product owner before starting: the new name of
`customsComponents/` (proposal: `app/components/shared/`), the code word for the list
(proposal: `checklist` in the client, `todo` stays on the server and in the API), and whether
the URL `/expense` becomes `/budget` (visible to users, so optional). After issues 4 to 7, to
avoid conflicts. Size M, large diff, easy review.

### 9. Jest tests share their fixtures and mocks

**Why.** The same user, flatmates and expenses are built inline in several files, and the same
two module mocks are rewritten 12 times (C8).

**What.** Typed builders in `client/__test__/fixtures/`, mock helpers for the router and for
`useAuth`, a Jest setup file.

**Done when**
- [ ] `aUser()`, `aFlatmate()`, `anExpense()`, `aBudget()` and `aChecklist()` exist and are
      used wherever these objects were inline.
- [ ] One helper mocks `next/navigation`, one mocks `useAuth`.
- [ ] `jest.config.ts` has a setup file with jest-dom and the `ResizeObserver` stub; test files
      no longer import them.
- [ ] `.claude/rules/frontend.md` names the fixtures folder.

**Notes.** After issue 3 (the builders use the fixed types). Size S.

### 10. Server tests share factories and one layout

**Why.** 36 `create_user` and 31 flat creations in 21 files, six private `_user` helpers, two
layouts (S1).

**What.** Factories in `server/api/tests/helpers.py`; folders by subject only.

**Done when**
- [ ] `make_user`, `make_flat`, `make_budget` and `make_todo` exist; no test class defines its
      own `_user`.
- [ ] `tests/models/`, `tests/serializers/` and `tests/views/` are gone; their files are in
      subject folders (`budget/`, `flat_share/`, `todo/`…).
- [ ] Tests log in with `force_authenticate`, except the tests about tokens.
- [ ] `docs/architecture.md` and `docs/getting-started.md` name the new path of the flat
      isolation test.
- [ ] The number of tests run by `make -C server test` is the same before and after.

**Notes.** Independent of the client work. Size M.

### 11. Flat and invitation rules live with their models

**Why.** A serializer imports from a view inside a method to avoid a cycle; a view imports a
helper from another view; one rule is written two ways (S2, S3).

**What.** Move the rules next to the data. Internal names only.

**Done when**
- [ ] `Invitation` has the lifetime and an `expires_at` property; `invitation_serializer.py`
      has no import inside a method.
- [ ] `delete_flat_if_empty` is not defined in a view module.
- [ ] "The user already has a flat" is tested the same way in both views.
- [ ] `urls.py` registers the flat routes on one nested router; route names and paths are
      unchanged (`make -C server probe` lists the same routes).
- [ ] `MyTokenObtainPair*` are renamed.

**Notes.** No API change, no migration. `Expense.user` `related_name` and `Todo.updateDate`
stay: the first needs a migration, the second is in the API. Size S.

### 12. The AI setup describes and enforces the client patterns

**Why.** One skill is out of date, the frontend rules are silent on structure, and two rules
are broken without any tool noticing (A1 to A4).

**What.** Update the skill and the rules to the code as it is after issues 4 to 9; let ESLint
hold the two import rules.

**Done when**
- [ ] `new-endpoint` step 10 throws `AppError` through the helper of issue 5, and the skill
      has steps for a new error code, the texts in both languages and the client type.
- [ ] `.claude/rules/frontend.md` has a section "How the code is organised": folders, file
      names, `useLoad`, `ErrorMessage`, fixtures.
- [ ] ESLint fails on an import of `@/utils/api` outside `client/api/services/` and on `fetch`
      in `app/` or `context/`.
- [ ] `.claude/settings.json` allows `i18n:check`, `error-codes` and `e2e`.
- [ ] The two lessons of `lessons/django.md` that are now rules are removed.
- [ ] `CLAUDE.md` mentions `client/AGENTS.md` and lists `client/context/` and `client/types/`
      (or links to the map of issue 1).

**Notes.** Last. The ESLint part can move to issue 4 if wanted earlier. Size S.

### Dependencies between the issues

| Issue | Needs |
|---|---|
| 1, 2, 10, 11 | nothing |
| 3 | nothing (a decision on categories) |
| 4 | 2 |
| 5 | nothing; easier after 4 |
| 6 | 5 |
| 7 | a decision from #203 on the select |
| 8 | 4, 5, 6, 7 merged (to avoid conflicts); three naming decisions |
| 9 | 3; easier after 8 |
| 12 | 5, 6, 8, 9 |

## Not verified

- **Nothing was executed.** No test, lint, build or `knip`-style tool was run. Every "not
  used" is a `grep` result. Dynamic uses would not show; none is expected in this code.
- **`components.json`.** That fixing the aliases makes `shadcn add` write to the right folder
  was not tried.
- **The two unused Radix packages.** Confirmed unused in the sources; whether another package
  needs them was not checked in the lockfile.
- **Model fields without a reader** (`phone`, `date_updated`, `update_date`). Checked in the
  Python sources only; the admin site shows every field of a registered model.
- **Docs.** Only the statements listed in D1 to D5 were compared with the code. `docs/api.md`
  was not checked route by route.
- **Interface texts and the two catalogs** were not read: `i18n:check` and `/review-writing`
  cover them.
