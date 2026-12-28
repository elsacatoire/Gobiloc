# Styling, theming and UI structure audit, December 2026

Answer to [issue #203](https://github.com/elsacatoire/Gobiloc/issues/203).

- **Scope**: `client/` only: Tailwind setup, shadcn components, theming, the component tree, and
  how to test the look of the app.
- **Code read**: `main` at commit `ee5ff15`. File names, line numbers and counts are those of
  that commit.
- **Method**: every file under `client/app/` was read or scanned with scripts (class names,
  colours, imports). The Tailwind CSS was built with the project config
  (`npx tailwindcss -i app/globals.css`) to see what the classes really produce. The 11 shadcn
  files were compared with the current "default" style of the shadcn registry. Contrast ratios
  were computed from the Tailwind 3 palette and the HSL values of `globals.css` (WCAG 2 formula).
- **Not done**: nothing was looked at in a browser. Contrast and "this rule is invalid CSS"
  findings come from computed values and from the CSS grammar, not from a screen. No styling
  code was changed.

Each fact is **verified** (counted or produced by a tool) or **read** (deduced from the code).

## Summary

| Question | Short answer |
|---|---|
| Is shadcn still a good choice? | Yes, keep it. The setup around it is broken (`components.json` points to folders that do not exist) and the brand colours were written into `button.tsx` instead of the theme. Fix the setup, do not change the library. |
| Another folder for shared components? | Yes, but one folder, not a package. Today the "shared" folder is `customsComponents/`, with page-only components in it, while the most shared component (`Avatar`, 7 importers) lives in `profile/`. Add `components/common/` for small building blocks and flatten the rest. |
| Is Tailwind set up well? | It works, but the theme is not used: app code has 106 palette classes (`text-teal-700`…) and 4 token classes (`bg-background`…). `cn()` is never used outside `ui/`. The config has dead entries. Tailwind is on 3.4 (LTS line), one major behind. |
| Cleaner theming for light/dark? | There is no dark mode today: `.dark` values exist in the CSS but nothing ever sets the class, and no `dark:` variant exists. The 106 palette classes would break it. Move the brand to semantic tokens first; a dark theme is then a small step, if the product wants one. |
| Should styling be refactored? | Yes, in small steps, in this order: safety net (screenshots), setup, tokens, four shared building blocks, then the palette classes. No redesign, no rewrite of `ui/`. |
| Visual regression tests? | Playwright `toHaveScreenshot` in the existing `e2e/` project and `docker` CI job: about 10 pages in 2 sizes, baselines committed in the repo, no new dependency. Storybook-based tools cost more than they bring at this size. |

The most useful single change: give the brand colours a name in the theme (`primary` = teal,
and so on) and use these names everywhere. It answers three of the six questions at once.

## Numbers

All **verified**, outside `app/components/ui/` unless said otherwise.

| What | Count |
|---|---|
| `.tsx` files of the app / lines | 59 / 4,537 |
| shadcn files in `ui/` / lines | 11 / 753 |
| `className=` attributes | 395 |
| Distinct class strings | 211 |
| Palette colour classes (`text-teal-700`, `bg-white`…) | 106 uses, 35 distinct, in 36 files |
| Theme token classes (`bg-background`, `border-input`…) | 4 uses, in 2 files |
| `dark:` variants (app and `ui/`) | 0 |
| Arbitrary values (`w-[350px]`…) | 4 |
| Hex colours, inline `style` attributes | 0, 0 |
| `cn()` calls | 0 (10 class names built with template strings) |
| Native `<select>` / `<button>` / `<input>` / `<table>` | 6 / 3 / 2 / 1 |
| Error messages (`role="alert"` or red text) | 17, in 5 different styles |
| `<h1>` / `<h2>` | 15 / 24 |
| lucide icons / import lines | 20 / 15 |

Palette classes by family: teal 25, gray 25, slate 17, red 15, white 10, amber 6, orange 4,
blue 2, black 1, yellow 1. Gray and slate are two neutrals used for the same job.

## 1. Is shadcn still a good choice?

### Facts

**What is used** (verified, number of importing files):

| Component | Importers | Radix package |
|---|---|---|
| `card` | 14 | none |
| `button` | 13 | `react-slot` |
| `input` | 9 | none |
| `label` | 5 | `react-label` |
| `checkbox` | 2 | `react-checkbox` |
| `dialog` | 2 | `react-dialog` |
| `table` | 2 | none |
| `popover` | 1 | `react-popover` |
| `select` | 1 | `react-select` |
| `toggle` | 0 | `react-toggle` |
| `toggle-group` | 0 | `react-toggle-group` |

`toggle.tsx` and `toggle-group.tsx` are imported by nothing: two files and two dependencies
(`@radix-ui/react-toggle`, `@radix-ui/react-toggle-group`) to remove.

**How much they were modified** (verified, diff against the registry's "default" style):

- `dialog`, `label`, `popover`, `table`: identical.
- `checkbox`, `input`, `select`, `toggle`, `toggle-group`: only version drift (the registry
  changed since 2024, the files did not).
- `button.tsx:12-18`: edited by hand. `default` is `bg-teal-700 … hover:bg-teal-500` instead of
  `bg-primary`; a variant `defaultSecondary` (orange) was added; `destructive` is a slate
  gradient that keeps `hover:bg-destructive/90`; `outline` hovers on `bg-teal-100`; `secondary`
  got `font-bold` and `shadow-lg`.
- `card.tsx:23,35`: header padding `p-3` instead of `p-6`, title `text-lg` instead of `text-2xl`.

So the brand lives in a generated file, not in the theme. `.claude/rules/frontend.md` says "do
not edit or restyle these files by hand", and the last hand edits date from 2024.

**The CLI setup is broken** (verified): `client/components.json` declares the aliases
`@/components` and `@/lib/utils`. The real paths are `@/app/components` and `@/app/lib/utils`
(`tsconfig.json` maps `@/*` to `./*`). `npx shadcn add <x>` would write to `client/components/ui/`
and import `cn` from a path that does not exist. Every file in `ui/` imports
`@/app/lib/utils`: they were fixed by hand after generation. The rule "add or update a
component with the shadcn CLI" cannot be followed today.

**Versions** (verified with `npm view` on 27/12/2026):

- The components are the 2024 generation: `React.forwardRef`, Tailwind 3, style "default",
  one `@radix-ui/react-*` package per primitive, `tailwindcss-animate`.
- The shadcn CLI is at 4.24.1. Its current output targets Tailwind 4 and React 19 (no
  `forwardRef`), the style "new-york", the single `radix-ui` package and `tw-animate-css`. The
  registry still serves the "default" style (the 11 files were fetched from it for this audit).
- The Radix packages in `package.json` are recent (`react-dialog` 1.3.6, `react-select` 2.5.1,
  `react-popover` 1.5.1) and work with React 19.3.

**Bugs in or around the generated files**:

- `dialog.tsx:49`: the close button reads `Close` to a screen reader, in English, in every
  language (read). It is the only interface text outside the catalogs.
- `globals.css:15`: `--popover-foreground: 50.2 100% 50%` is a bright yellow; on the white
  popover the contrast is 1.42:1 (verified by computation). Two call sites work around it:
  `ListForm.tsx:86` (`text-slate-900` on each `SelectItem`) and `FlatmatePopover.tsx:101`
  (`text-gray-800`).
- `globals.css:20,35`: `--secondary` and `--ring` are written with commas (`172, 70%, 77%`),
  the others with spaces. `bg-secondary` still works, but `hover:bg-secondary/80`
  (`button.tsx:17`) compiles to `hsl(172, 70%, 77% / 0.8)`, which is not valid CSS (verified in
  the built CSS; the "invalid" part is from the CSS grammar, not seen in a browser): the
  `secondary` button has no hover state.
- Six native `<select>` and one Radix `Select` do the same job with four different looks (see
  section 5).

### Recommendation

**Keep shadcn.** The reasons to move would be a library that is abandoned, a need for
components it does not have, or a design that fights it. None applies: 9 components are in
use, they are accessible (Radix), the code is ours to change, and nothing in the roadmap needs
more than shadcn offers. A move to MUI, Mantine or Chakra would replace about 60 import sites
and bring a second styling system next to Tailwind, for no gain a user would see.

What to change:

1. Fix `components.json` so the CLI writes in the right place, and remove the two unused
   components.
2. Move the brand out of `button.tsx` into the theme (section 4), so `button.tsx` goes back to
   the registry version plus, at most, a documented list of project variants.
3. Change the rule in `.claude/rules/frontend.md`: "generated, never edit" is not how shadcn
   is meant to be used and is not what happened. Say instead: colours and radius come from the
   theme; a variant may be added in `ui/` when it is listed in the docs; anything else goes in
   `components/common/`.
4. Do not move to the "new-york" style or the unified `radix-ui` package now. It makes sense
   together with Tailwind 4 (section 3), as one later step.

## 2. Do we need another folder for shared components?

### Facts

The tree today (verified):

```
client/app/
  components/
    ui/                 11 shadcn files
    customsComponents/
      auth/             RegisterCard, RegistrationOptions
      design/           LogoFullName, LogoLetter
      flatmates/        FlatmateDetails, FlatmatePopover, FlatmateStatusBadge
      home/             CreateFlatCard, FlatInviteCard, FlatNewsCard, FlatmatesCard, InviteCode, JoinFlatCard
      layout/           AppShell, FooterDesktop, HeaderMobile, Navbar, NavbarHeaderDesktop
      links/            ContactLink, GobilocDescriptionLink, RegisterLink, UseGobilocLink, UsefulLinks
      settings/         LanguageSwitch, WritingStyleSwitch
  <route>/components/   expense (5), list (4), list/[listId] (2), profile (6)
```

Who imports what (verified, importers counted by area):

- `profile/components/Avatar.tsx` is the most shared component of the app: 7 importers in 5
  areas (layout, home, flatmates, flatmate page, profile). It lives in a route folder.
- `profile/components/ProfileItemsFields.tsx` is used by the profile and by the registration
  form (`auth/RegistrationOptions`).
- In `customsComponents/home/`, four of six files are used by the home page only. `auth/` is
  used by `/register` only.
- There is no folder for small building blocks. What should be one is written inline each time:

| Pattern | Occurrences | Where |
|---|---|---|
| Error message under a form | 17, in 5 styles | `text-red-500` (10 with `role="alert"`, 2 without: `JoinFlatCard.tsx:59`, `list/page.tsx:77`), `text-red-700 text-sm` (3), no class (2: `flatmate/[id]/page.tsx:59`, `RegisterCard.tsx:146`) |
| Native select | 6, in 3 styles | `rounded border border-slate-500 bg-white px-2 py-1 text-gray-800` (`LanguageSwitch.tsx:56`, `WritingStyleSwitch.tsx:69`, `BudgetCurrency.tsx:73`), the same with `py-2 text-sm` (`CreateFlatCard.tsx:88`), a `selectClass` constant declared twice with the same text (`ProfileDetailsCard.tsx:31`, `ProfileItemsFields.tsx:32`) |
| Link that looks like a button | 3 | `bg-teal-700 text-white px-4 py-2 rounded hover:bg-teal-800` (`UseGobilocLink.tsx:17,26`, `RegisterLink.tsx:17`), while `Button asChild` and `buttonVariants` exist |
| Text link | 10, in 6 styles | teal with or without `font-semibold`, with `underline` or `hover:underline`, `visited:` teal-700 or teal-800, orange (`GobilocDescriptionLink.tsx:13`, copied in `profile/page.tsx:188`) |
| Section title | 24 `<h2>`, in 5 styles | `text-lg md:text-2xl font-semibold` (7), `text-xl font-semibold mb-2` (7), `text-lg md:text-xl font-semibold mb-2` (6), `text-2xl font-semibold mb-4` (3), one more in `login/page.tsx:18` |
| Page container | 4 shapes | `flex flex-col gap-4 md:gap-8 md:max-w-4xl md:m-auto` (3), `container mx-auto p-4 max-w-2xl` (4), `max-w-5xl m-auto` (1), `w-[350px]` cards (3) |
| Hint under a field | 12, in 3 styles | `text-sm text-gray-600` (6), `text-xs text-gray-600` (3), `text-slate-700` (3: `BudgetCurrency.tsx:60,83`, `CreateFlatCard.tsx:100`) |
| Pill / badge | 2 | `FlatmateStatusBadge.tsx:36` (slate), `FlatmateDetails.tsx:44` (amber) |
| Menu item | 3 copies | the `menuItems` array is declared in `Navbar.tsx:10` and `NavbarHeaderDesktop.tsx:13`; the "active link" classes are written three times (also `FooterDesktop.tsx:35`) |

- `Avatar` takes its size in a prop named `style` that holds class names (`style="w-8 h-8"`,
  5 call sites). It reads like an inline style and `cn()` is not used to merge it.
- `customsComponents` is a typo that every import carries.

### Recommendation

**Yes: one more folder, three levels, no package and no Storybook.** The app is one client of
59 files; a separate package or a strict atoms/molecules/organisms tree would cost more than
it gives.

```
client/app/components/
  ui/         shadcn primitives. Changed with the CLI or by a documented variant.
  common/     small project building blocks: no API call, no flat or user logic.
  layout/     the frame of the app (AppShell, headers, menus, footer).
  auth/ flatmates/ home/ profile/ settings/ links/
              blocks tied to a subject and used by more than one route.
client/app/<route>/components/
              used by this route only.
```

Rule to write in `.claude/rules/frontend.md`: a component starts in its route folder; it moves
to `components/<subject>/` the day a second route imports it; it goes to `common/` only if it
knows nothing about flats, users or the API.

What moves (pure moves, no behaviour change):

| From | To |
|---|---|
| `components/customsComponents/*` | `components/*` (the `customsComponents` level disappears) |
| `profile/components/Avatar.tsx` | `components/common/Avatar.tsx`, prop `style` renamed `className` |
| `components/customsComponents/design/Logo*.tsx` | `components/common/` |
| `profile/components/ProfileItemsFields.tsx` | `components/profile/` |

What is created in `common/` (one issue each, section "Proposed issues"): `FormError`,
`FieldHint`, `NativeSelect`, `TextLink`, `PageContainer`, `PageTitle` / `SectionTitle`, `Badge`.
Seven components remove about 70 of the 211 distinct class strings.

## 3. Is Tailwind set up well?

### Facts

**Version** (verified): `tailwindcss` 3.4.19 is installed (`^3.3.0` in `package.json`). It is
the head of the `v3-lts` line; `latest` is 4.3.5. PostCSS setup with `autoprefixer`, config in
`tailwind.config.ts`, one plugin (`tailwindcss-animate` 1.0.7). `tailwind-merge` is 2.2.2
(latest 3.7.3; version 3 is the one written for Tailwind 4).

**Config** (`client/tailwind.config.ts`, verified against the built CSS):

- `content` lists four globs; three match nothing (`./pages`, `./components`, `./src`). Only
  `./app/**/*.{ts,tsx}` is real.
- `colors.danger` (`hsl(0, 100%, 50%)`, line 54): used by no class.
- `keyframes` and `animation` for `accordion-*` (lines 62-75): there is no accordion.
- `container` (centered, `2rem` padding, `1400px`): used by 4 pages, all of which add
  `mx-auto p-4 max-w-2xl`, so the config is overridden each time.
- `darkMode: ["class"]`: nothing sets the class (section 4).
- No font in the theme: `Inter` is applied by a class on `<body>` (`layout.tsx:38`), which is
  fine, but there is no `font-sans` token.

**Tokens** (`client/app/globals.css`): 19 colour variables and `--radius` for `:root`, the
same for `.dark`. Plus `--primary-text: "gray-800"` (line 37), a string that nothing reads.

**How the app uses them**: it does not. 106 palette classes against 4 token classes. The
tokens reach the screen only through `ui/` (60 token classes there). In practice the theme
says `--primary` is a dark navy, and the app is teal, amber and orange.

**`cn()`**: defined in `app/lib/utils.ts`, used by every `ui/` file, by no app file. Ten class
names are built with template strings, five of them to append a `className` prop
(`LanguageSwitch.tsx:50`, `WritingStyleSwitch.tsx:61`, `InviteCode.tsx:62`,
`FlatmateDetails.tsx:30`, `Avatar.tsx:12`). Without `tailwind-merge`, a caller cannot override
a class of the component (`gap-1` then `gap-4` both stay, the CSS order decides).

**Classes that produce no CSS** (verified: absent from the built CSS):

- `HeaderMobile.tsx:28`: `md:text-1xl` does not exist.
- `NavbarHeaderDesktop.tsx:31`: the class string starts with a stray backtick, so `` `flex ``
  is not `flex`.
- `TableTasks.tsx:81,90`: `justify-left` does not exist.
- `ListForm.tsx:103`: `col-span-3` on a child of a flex row has no effect (read).

**Scales in use** (verified): 15 distinct font-size utilities, 5 font weights (36
`font-semibold`, 30 `font-bold`), 16 gap utilities (mostly `gap-2`, `gap-4`, `md:gap-8`), 19
padding utilities, 23 margin utilities (27 `mb-4`). Layout mixes `gap-*` (111 uses) with
`mb-*` / `mt-*` (about 60) and `space-*` (5). Arbitrary values are rare (4), which is good.

**Plain CSS** in `globals.css`: 100 lines for the ten "bubbles" of the login page
(lines 99-203), with French comments, and a global rule `html, body { overflow: hidden }` /
`main { overflow-y: auto }` (lines 80-97) that the layout depends on (section "Other
findings").

**Not in place**: no class sorting (Biome 1.9.4 formats but does not sort Tailwind classes; its
`useSortedClasses` rule exists as a "nursery" rule), no lint rule against palette colours.

### Recommendation

The setup is sound; the framework is used below its level because the theme is bypassed.

1. Clean the config: one `content` glob, remove `danger`, the accordion keyframes,
   `--primary-text`; set the `container` to what the pages want or stop using it.
2. Make the theme the source of colours (section 4), then forbid palette colour classes in app
   code with a small check script next to `i18n-check.mjs` (a regular expression on
   `client/app`, `ui/` excluded). It is the only way the count stays at 0.
3. Use `cn()` in every component that takes a `className` prop.
4. Turn on class sorting in Biome if the team wants it (optional, one noisy PR).
5. **Tailwind 4: later, not now.** 3.4 is the LTS line and nothing here needs version 4. The
   migration changes the config format (CSS `@theme` instead of `tailwind.config.ts`), the
   PostCSS plugin, the animation plugin and what the shadcn CLI generates. Do it after the
   tokens and the screenshot tests exist, as one PR with the official upgrade tool
   (`npx @tailwindcss/upgrade`), together with the shadcn refresh of section 1.

## 4. Cleaner theming for light and dark

### Facts

**How themes are defined**: shadcn's two blocks in `globals.css`, `:root` (lines 6-38) and
`.dark` (lines 40-68), HSL triplets read as `hsl(var(--x))` in `tailwind.config.ts`.

**How they are switched**: they are not (verified). No code adds the `dark` class
(`classList`, `next-themes`, `data-theme`, `prefers-color-scheme`: 0 matches in `app/`,
`context/`, `utils/`, `i18n/`), `<html>` is rendered with `lang` only (`layout.tsx:37`), and
no `dark:` variant exists. The `.dark` block is the untouched shadcn "slate" default. **The
app has one theme, light.**

**The light theme is half shadcn "slate", half hand-made** (read):

| Token | Value | Remark |
|---|---|---|
| `--primary` | `222.2 47.4% 11.2%` (navy) | the real primary is `teal-700`, hard-coded in `button.tsx:12` and 25 times in the app |
| `--secondary` | `172, 70%, 77%` (light teal) | commas; used by 2 buttons (`EditProfile.tsx:138`, `ProfileDetailsCard.tsx:212`) |
| `--accent` | `180 100% 90%` (pale cyan) | custom |
| `--ring` | `180, 100%, 25%` (teal) | commas |
| `--popover-foreground` | `50.2 100% 50%` (yellow) | 1.42:1 on white, overridden at both call sites |
| `--destructive` | red | the `destructive` button does not use it: it is a slate gradient |
| brand amber | none | the header gradient is `from-amber-200 to-amber-500` (`NavbarHeaderDesktop.tsx:27`) and `from-yellow-200 to-amber-400` (`HeaderMobile.tsx:21`): two different gradients for the same header |
| dark surface | none | `bg-gray-800 text-white` in `Navbar.tsx:26,31` and `FooterDesktop.tsx:22` |

**What would break if `dark` were turned on today** (computed against the `.dark` background
`222.2 84% 4.9%`):

- Text that would vanish: `text-gray-800` (9 uses) 1.36:1, `text-gray-700` 1.94:1,
  `text-slate-700` (5) 1.93:1, `text-gray-600` (10) 2.64:1, `text-black` 1.05:1.
- Light surfaces that would stay light while the text turns light: `bg-white` (5 uses, among
  them the six selects and `UserProfileCard.tsx:53`), `bg-teal-50` (`ChecklistCard.tsx:23`),
  `bg-slate-50` (`TableTasks.tsx:74`), `bg-slate-100`, `bg-amber-100`: about 1.05:1.
- Links: `text-teal-700` (12 uses) 3.65:1, `text-orange-700` 3.86:1, both under 4.5:1.
- Icons coloured with CSS names through the `color` prop, outside any theme: `color="teal"`
  (`EditProfile.tsx:82`, `ChecklistHeader.tsx:63`), `color="darkred"` (`TableTasks.tsx:67`),
  `color="white"` (3).

**Contrast problems in the light theme, today** (computed, WCAG AA wants 4.5:1 for text and
3:1 for the edge of a field):

| Where | Pair | Ratio |
|---|---|---|
| Error messages, 12 uses | `text-red-500` on white | 3.76 |
| "Joining…" message, `JoinFlatCard.tsx:68` | `text-blue-500` on white | 3.68 |
| Main button, hover | near-white on `teal-500` | 2.38 |
| "Register" button, hover (`defaultSecondary`) | near-white on `orange-500` | 2.68 |
| Active menu item, desktop (`NavbarHeaderDesktop.tsx:48`) | `teal-700` on the amber gradient | 4.39 at the left end, 2.55 at the right end |
| Active profile ring (`NavbarHeaderDesktop.tsx:62`) | `teal-400` on `amber-500` | 1.15 |
| Field border (`--input`) | on white | 1.23 |
| Selected avatar ring (`EditProfile.tsx:104`) | `teal-600` on white | 3.74 (fine for a ring) |

The field border explains three local fixes: `className="border border-slate-500"` on the
`Input` of `CreateFlatCard.tsx:71,80` and `JoinFlatCard.tsx:56`, while the seven other files
that use `Input` keep the pale border.

Fine as they are: `teal-700` on white 5.47, `gray-600` on white 7.56, `orange-700` on white
5.18, `red-700` on white 6.47, the focus ring on white 4.8, amber on `gray-800` 10.18.

### Recommendation

**Do the tokens whether or not a dark theme is wanted.** They fix the light theme (one place
for the brand, contrast decided once) and make dark a matter of one block of values.

Token proposal. Keep shadcn's names, so `ui/` needs no change, give them the real brand
values, and add the few the app needs:

| Token | Light value (today's colour) | Replaces |
|---|---|---|
| `primary` / `primary-foreground` | `teal-700` / white | `bg-teal-700`, `text-teal-700`, `color="teal"` |
| `primary-hover` | `teal-800` (7.58:1 with white) | `hover:bg-teal-500`, `hover:bg-teal-800` |
| `secondary` / `secondary-foreground` | light teal, written with spaces | as today |
| `brand` / `brand-foreground` | `amber-400` / `gray-800` | header gradients, `text-amber-300` |
| `cta` / `cta-foreground` | `orange-700` / white | `defaultSecondary`, the orange links |
| `inverse` / `inverse-foreground` | `gray-800` / white | bottom menu, footer |
| `destructive` | `red-700` for text, the same family for the button | `text-red-500`, `text-red-700`, `color="darkred"`, the slate gradient |
| `success` | `teal-700` | the "saved" message (`ProfileDetailsCard.tsx:209`) |
| `info` | `blue-700` | `text-blue-500` |
| `muted` / `muted-foreground` | as today | `text-gray-500/600`, `text-slate-700`, `bg-slate-50/100` |
| `foreground` | as today | `text-gray-800`, `text-black`, `text-slate-900` |
| `card`, `popover`, `background` | as today, `popover-foreground` fixed to the foreground | `bg-white` |
| `input` | a border at 3:1 or more (`slate-500` is 4.76) | `border-slate-500` overrides |
| `accent` | `teal-50` | `bg-teal-50`, `hover:bg-teal-100` |

Rules that go with it: app code uses token classes only (`bg-primary`, `text-muted-foreground`,
`text-destructive`); palette classes are allowed in `globals.css` values and nowhere else; one
neutral family (slate, since shadcn's base colour is slate), not gray and slate; icons take
their colour from `currentColor` (a `text-*` class), never from the `color` prop.

Dark theme, if wanted (**product decision**, see "Open questions"): write real `.dark` values
for the tokens above, then switch the class on `<html>` in `layout.tsx` from a cookie, the way
the language and the writing style are already resolved on the server (`layout.tsx:25-33`):
no flash on load and no new dependency (`next-themes` is not needed). Three choices: system
(default, `prefers-color-scheme`), light, dark, next to `LanguageSwitch`. Without the token
work first, dark mode would need a `dark:` twin for each of the 106 palette classes.

## 5. Should styling be refactored?

### Facts

Sections 1 to 4 give the list. What repeats, in numbers: 106 palette classes, 17 error
messages in 5 styles, 6 native selects in 3 styles plus a Radix one, 24 `<h2>` in 5 styles,
10 text links in 6 styles, 4 page containers.

The risk is low: there is no CSS module and no styled component, 0 inline style, and only one
Jest test reads a class name (`__test__/AppShell.test.tsx:26`, `md:hidden`). The risk is
visual, and nothing checks the look today.

### Recommendation

**Yes, as a series of small PRs, each of which changes no pixel on purpose or changes one
named thing.** Order:

1. **Screenshot tests first** (section 6), so that each following PR shows its visual diff.
2. **Setup**: `components.json`, unused components and config, dead classes. No visual change
   expected.
3. **Folders**: the moves of section 2. No visual change.
4. **Tokens**: the theme gets the brand values; `button.tsx` uses them. Visible changes are
   the intended fixes only (hover states, popover text).
5. **Building blocks**, one PR each: `FormError` + `FieldHint`, `NativeSelect`, `TextLink` and
   link-buttons, `PageContainer` + titles. Each removes one family of duplicates and settles
   one look.
6. **Remaining palette classes** to tokens, then the check that forbids them.
7. **Then, if wanted**: dark theme; Tailwind 4 with the shadcn refresh.

What not to touch:

- The look itself (amber header, teal actions, wavy underline of the active menu item): the
  refactoring keeps the design, it does not redo it.
- `ui/` beyond `button.tsx` and `card.tsx`: the other nine files match the registry.
- The bubbles of the login page: 100 lines of plain CSS, self-contained, decorative. Translate
  the two French comments and leave them.
- The native `<select>` as an element: on a phone it opens the system picker, which is better
  than a Radix listbox for a list of currencies. Give it one style; do not replace it. The
  opposite move is worth it: `ListForm.tsx` is the only user of the Radix `Select`, and making
  it native would remove `select.tsx` (160 lines) and `@radix-ui/react-select`.
- No CSS-in-JS, no CSS modules, no second component library, no design-token build tool.

## 6. Visual regression tests

### Facts

- `e2e/` is a separate npm project with `@playwright/test` 1.66.1 (the latest), one spec
  (`tests/smoke.spec.ts`, 118 lines), one browser project (Desktop Chrome), `workers: 1`,
  `retries: 0`.
- CI runs it in the `docker` job (`.github/workflows/ci.yml:97-131`): `docker compose up
  --build`, then `npx playwright install --with-deps chromium`, then `npm test`, on
  `ubuntu-latest`.
- The smoke test creates accounts with random names (`e2e-<hex>`), so its pages are not the
  same from one run to the next.
- `server` has a `seed_demo` command (`make -C server seed`): 2 flats, 3 accounts, fixed
  names, safe to run again.
- The font is `Inter` through `next/font/google`, which Next.js downloads at build time and
  serves itself: the text renders the same without network at run time (read).
- Things that move on the pages: the ten animated bubbles of `/login`, dates (14 uses of
  `formatDate` or `Date`), the invitation code.

### Options

| | Playwright `toHaveScreenshot` | Storybook + Chromatic | Storybook + self-hosted runner (test-runner or Loki) |
|---|---|---|---|
| New dependencies | none | `storybook` 11 and addons, a Chromatic account | `storybook` 11, addons, a runner |
| What must be written | one spec of about 100 lines | stories for every component, with mocks for next-intl, the auth context and the services | the same stories |
| What is compared | whole pages, as the user sees them | components alone | components alone |
| Baselines | PNG files in the repo, reviewed in the PR | in the Chromatic cloud, reviewed in their UI | PNG files in the repo |
| Cost | CI minutes: about 20 screenshots on a stack that is already up | free tier with a monthly snapshot quota, then paid | CI minutes plus a Storybook build |
| Flakiness | low if run on one OS and with fixed data | lowest (their browsers) | medium |
| Upkeep | re-record on an intended change | stories to keep alive for 59 files | stories to keep alive |

### Recommendation

**Playwright `toHaveScreenshot`, in the existing `e2e/` project and `docker` job.** Storybook
answers a need the project does not have yet (a catalogue of many shared components shown to
designers). Come back to it if `components/common/` grows past about 15 components.

Shape:

- A second spec, `e2e/tests/visual.spec.ts`, and a second Playwright project so that the smoke
  test stays as it is. It logs in with a seeded demo account (the `docker` job runs
  `seed_demo` before), so names and amounts are fixed.
- Pages: `/login`, `/login/user`, `/register`, `/` without a flat, `/` with a flat, `/list`,
  one list, `/expense`, `/profile`, `/gobiloc`. Two sizes: 390×844 and 1280×800, because the
  layout changes at `md`. About 20 images.
- Stability: `animations: "disabled"` (stops the bubbles), `mask` on dates and on the
  invitation code or a fixed clock (`page.clock`), `maxDiffPixelRatio: 0.01`, French locale as
  in the smoke test.
- **Baselines are recorded on Linux only**, because fonts do not render the same on macOS and
  on the CI runner. Two ways, both documented in `e2e/README.md`: a `make e2e-update` target
  that runs Playwright in its Docker image (`mcr.microsoft.com/playwright:v1.66.1`) against
  the local stack, and a manual workflow (`workflow_dispatch`) that records and uploads the
  images as an artifact.
- Baselines live in `e2e/tests/visual.spec.ts-snapshots/`, committed. At 20 images of 50 to
  150 kB the repo grows by 2 to 3 MB, plus the same again at each restyle. Git LFS is not
  needed at this size.
- On failure, upload `e2e/test-results/` (expected, actual, diff) as a CI artifact.
- A PR that changes the look on purpose re-records the images in the same PR; the reviewer
  sees the before/after in the diff of the PNG files on GitHub.

Limits to accept: one browser (Chromium), no hover or focus states, no dark theme until one
exists. The `docker` job builds the development image (`client/Dockerfile:19` runs
`npm run dev`); screenshots are steadier on a production build, which is worth checking when
the spec is written (not verified here).

## Other findings

**Accessibility**

- Keyboard focus: `ui/` components have a visible ring (`focus-visible:ring-2
  focus-visible:ring-ring`, teal, 4.8:1 on white). Outside `ui/` there is no focus style at
  all (0 `focus` class in app code, except `peer-focus-visible:ring-2` in `EditProfile.tsx:104`):
  links, the three raw buttons and the six selects rely on the browser default. Not seen in a
  browser; to check when the building blocks are made.
- Headings: the header already holds an `<h1>` (`HeaderMobile.tsx:28`,
  `NavbarHeaderDesktop.tsx:35`, the latter only shows "obiloc" next to the logo), and pages add
  their own. The budget page has four more, one per card (`ExpenseForm.tsx:69`,
  `ExpenseList.tsx:43`, `ExpenseSummary.tsx:33`, `FlatmatesBalance.tsx:47`); `ExpenseSummary`
  uses an `<h1>` for a sentence with the total. Card titles are sometimes `CardHeader` with
  `font-bold` (7 uses, a `<div>`), sometimes `CardTitle` (5 uses, an `<h3>`).
- `register/page.tsx:6` renders a `<main>` inside the `<main>` of `AppShell.tsx:55`: two
  nested main landmarks.
- Two error messages have no `role="alert"` (`JoinFlatCard.tsx:59`, `list/page.tsx:77`), so a
  screen reader does not announce them.
- `dialog.tsx:49`: "Close" in English (section 1).
- Contrast: table in section 4.

**Responsive**

- One breakpoint does almost all the work: 86 `md:` classes, 11 `sm:`, 1 `lg:`. Consistent.
- Two patterns render content twice and hide one copy: `AppShell.tsx:49-61` (two headers, two
  footers) and `expense/page.tsx:71,83` (the expense list). The e2e test already has a helper
  to pick "the visible one" (`smoke.spec.ts:26`). It doubles the DOM and makes tests and screen
  readers depend on `hidden` being right. Prefer one copy and CSS order (`md:order-*`) or
  grid areas.
- `globals.css:80-97` locks the page (`overflow: hidden` on `html` and `body`) and scrolls
  `<main>`, with fixed headers and `pt-20` on `main` (`AppShell.tsx:55`). It works, but it
  blocks the address bar from hiding on phones and makes the nested `<main>` above scroll
  oddly. Worth a look when `PageContainer` is made; not a priority.
- Fixed widths: the three auth cards are `w-[350px]`; a 320 px wide phone, minus the `p-4` of
  `main`, has 288 px (read, not seen).

**Spacing and type**

- No written scale. In practice: gaps 2 / 4 / 8, card padding `p-3`, text `sm` / `lg` / `xl` /
  `2xl`. `PageContainer`, `PageTitle` and `SectionTitle` are where to settle it.
- Card padding is uneven: `CardHeader` was changed to `p-3`, `CardContent` is still `p-6
  pt-0`, and 6 call sites override it with `p-3`.

**Icons**

- One library, `lucide-react` 1.96.0 (the latest), 20 icons. Good.
- Sizes are set five ways: `h-5 w-5` (8), `min-w-10` (8, a minimum width that leaves the size
  at lucide's default 24 px and adds side space), `h-4 w-4`, `h-7 w-7`, `h-3 w-3`, plus
  `w-6 h-6` with `strokeWidth` 1 in the mobile menu and 2 in the desktop one. The current
  shadcn `Button` sizes its icons itself (`[&_svg]:size-4`); the local copy predates that.
- `aria-hidden` on decorative icons is set in one place (`FlatmateStatusBadge.tsx:37`); icon
  buttons do have an `aria-label`.

**Images**

- `public/images/gobilocShort.png` is 700 kB and `logoShortClear.png` 168 kB for a 30 px logo.
  `next/image` resizes them, so the cost is on the server, not the user. An SVG logo would be
  cleaner.

## Open questions for the product owner

1. **Do we want a dark theme?** The token work is worth doing either way; the dark values and
   the switch are one more issue (issue 9 below) only if the answer is yes.
2. **Is the amber / teal / orange palette final?** The tokens can name today's colours as they
   are. If a redesign is planned, do it by changing the token values after issue 4, not before.
3. **Error red**: `red-500` fails contrast on white. The proposal is `red-700` everywhere
   (6.47:1). It is slightly darker than today on 12 messages.

## Proposed issues

Nine issues, each one reviewable PR, in order. 1 to 3 are independent and can start at once;
the others say what they need. Nothing was filed on GitHub.

### 1. A change to the look of a page fails CI until its screenshots are updated

**Why.** Nothing checks the look of the app. The refactoring proposed by the styling audit
(`docs/audit/2026-12-styling.md`) touches every page; reviewers need to see what moved.

**What.** A Playwright spec takes screenshots of the main pages in a phone size and a desktop
size and compares them with images kept in the repo.

**Done when**

- [ ] `e2e/tests/visual.spec.ts` covers `/login`, `/login/user`, `/register`, `/` without and
      with a flat, `/list`, one list, `/expense`, `/profile`, `/gobiloc`, at 390×844 and 1280×800.
- [ ] It logs in with a seeded demo account; the `docker` CI job seeds the data before.
- [ ] Animations are disabled; dates and the invitation code are masked or the clock is fixed.
- [ ] Running the spec three times in a row on CI gives no diff.
- [ ] Baselines are committed and were recorded on Linux; `make e2e-update` (Playwright Docker
      image) re-records them, and `e2e/README.md` says how and when.
- [ ] On failure, CI uploads the expected / actual / diff images as an artifact.
- [ ] The smoke test still runs as before.

**Notes.** `e2e/playwright.config.ts` (second project), `e2e/tests/`, `.github/workflows/ci.yml`
(`docker` job), `Makefile`, `e2e/README.md`. Check whether the job should run the production
image instead of `npm run dev` for steadier pages. Depends on: nothing.

### 2. `npx shadcn add` writes components where the app expects them

**Why.** `client/components.json` points to `@/components` and `@/lib/utils`, which do not
exist: the CLI cannot be used, though the frontend rules ask for it. Two generated components
and several config entries are used by nothing.

**What.** The shadcn and Tailwind setup matches the repo, with no dead entry.

**Done when**

- [ ] `components.json` aliases are `@/app/components`, `@/app/components/ui`, `@/app/lib/utils`;
      adding a throwaway component with the CLI lands in `app/components/ui/` and compiles
      (then is removed).
- [ ] `toggle.tsx`, `toggle-group.tsx`, `@radix-ui/react-toggle` and
      `@radix-ui/react-toggle-group` are gone.
- [ ] `tailwind.config.ts`: `content` is `./app/**/*.{ts,tsx}` only; `colors.danger` and the
      accordion keyframes and animations are removed.
- [ ] `globals.css`: `--primary-text` is removed; `--secondary` and `--ring` are written with
      spaces, so `hover:bg-secondary/80` compiles to valid CSS.
- [ ] `.claude/rules/frontend.md` ("Generated code") says what may be changed in `ui/` and how.
- [ ] `npm --prefix client run check` passes; the screenshots show no diff except the hover
      of the `secondary` button, which screenshots do not cover.

**Notes.** `client/components.json`, `client/tailwind.config.ts`, `client/app/globals.css`,
`client/package.json`, `.claude/rules/frontend.md`, `docs/getting-started.md:234`. Depends on:
nothing (better after 1).

### 3. Classes that do nothing are fixed, and the close button of dialogs is translated

**Why.** Four class names produce no CSS, one page nests two `<main>`, and the dialog close
button says "Close" in English to screen readers.

**What.** Small fixes, no design change.

**Done when**

- [ ] `HeaderMobile.tsx:28` (`md:text-1xl`), `NavbarHeaderDesktop.tsx:31` (stray backtick),
      `TableTasks.tsx:81,90` (`justify-left`) and `ListForm.tsx:103` (`col-span-3`) are fixed
      or removed.
- [ ] `register/page.tsx` no longer renders a `<main>` inside the `<main>` of `AppShell`.
- [ ] The label of the dialog close button comes from the catalogs, in French and English.
- [ ] `JoinFlatCard.tsx:59` and `list/page.tsx:77` have `role="alert"`.
- [ ] The two French comments of `globals.css` are in English.

**Notes.** For the dialog, pass the label from the callers or wrap `DialogContent` in
`components/common/`; `ui/dialog.tsx` cannot call `useTranslations` and stay generated.
Depends on: nothing.

### 4. Shared components live in `components/`, with a `common/` folder for building blocks

**Why.** The folder named `customsComponents` mixes page-only and shared components, the most
shared component (`Avatar`, 7 importers) lives in `profile/`, and there is no home for small
building blocks.

**What.** Files move; nothing changes on screen.

**Done when**

- [ ] `app/components/customsComponents/<x>/` is `app/components/<x>/`.
- [ ] `Avatar` and the two logos are in `app/components/common/`; `Avatar` takes `className`
      (merged with `cn`) instead of `style`.
- [ ] `ProfileItemsFields` is in `app/components/profile/`.
- [ ] `.claude/rules/frontend.md` states the rule: route folder first, `components/<subject>/`
      when a second route needs it, `common/` when it knows nothing about flats, users or the API.
- [ ] `CLAUDE.md` (map), `docs/getting-started.md` and `docs/i18n.md` name the new paths.
- [ ] `npm --prefix client run check` passes; the screenshots show no diff.

**Notes.** About 40 import lines change. Do it when few PRs are open on `client/`, or rebase
them after. Depends on: nothing (better after 1).

### 5. The brand colours are theme tokens, and buttons use them

**Why.** The theme says the primary colour is navy while the app is teal, amber and orange,
written as palette classes in `button.tsx` and 106 times in the app. Hover states of the main
buttons fall to 2.4:1, and the popover text colour is a yellow at 1.4:1 that call sites override.

**What.** `globals.css` holds the real colours under semantic names; `button.tsx` and
`card.tsx` use them.

**Done when**

- [ ] Tokens exist for `primary` (teal), `primary-hover`, `brand` (amber), `cta` (orange),
      `inverse` (dark bar), `destructive`, `success`, `info`, and `input` has a 3:1 border;
      `popover-foreground` is the foreground colour.
- [ ] `button.tsx` has no palette class; `defaultSecondary` is renamed `cta`; `destructive`
      uses the `destructive` token or the design decision is written down.
- [ ] Every text / background pair of the buttons, at rest and on hover, is at 4.5:1 or more.
- [ ] The overrides `text-slate-900` (`ListForm.tsx:86`), `text-gray-800`
      (`FlatmatePopover.tsx:101`) and `border border-slate-500` on `Input` (3 places) are removed.
- [ ] `docs/` has a short page listing the tokens and when to use each.
- [ ] Screenshots are re-recorded; the PR lists the intended visual changes.

**Notes.** `client/app/globals.css`, `client/tailwind.config.ts`, `client/app/components/ui/button.tsx`,
`card.tsx`. Token table in the audit, section 4. Depends on: 2; needs 1 to be reviewable.

### 6. Form errors and field hints look the same everywhere

**Why.** 17 error messages use 5 styles (two are not announced to screen readers, twelve fail
contrast), and 12 hints use 3 styles.

**What.** Two components in `common/`, used by every form.

**Done when**

- [ ] `FormError` renders the message with `role="alert"` and the `destructive` token; no
      `text-red-*` is left in `client/app`.
- [ ] `FieldHint` replaces the `text-sm text-gray-600`, `text-xs text-gray-600` and
      `text-slate-700` hints; it takes an `id` for `aria-describedby`.
- [ ] Both have a Jest test.
- [ ] Screenshots are re-recorded.

**Notes.** Files listed in the audit, section 2. Depends on: 4, 5.

### 7. Every native select and every link has one style

**Why.** Six `<select>` have three looks and no focus style; ten text links have six; three
links imitate a button by hand while `Button asChild` exists.

**What.** `NativeSelect` and `TextLink` in `common/`; link-buttons use `Button asChild`.

**Done when**

- [ ] The six `<select>` use `NativeSelect` (same height, border and focus ring as `Input`);
      the two `selectClass` constants are gone.
- [ ] The checklist type of `ListForm.tsx` uses `NativeSelect` too, and `ui/select.tsx` and
      `@radix-ui/react-select` are removed, or the PR says why the Radix select stays.
- [ ] Text links use `TextLink` (one colour, one `visited` rule, a visible focus style).
- [ ] `UseGobilocLink.tsx` and `RegisterLink.tsx` use `Button asChild`; `login/page.tsx` no
      longer nests a `<button>` in a link.
- [ ] Screenshots are re-recorded.

**Notes.** `LanguageSwitch`, `WritingStyleSwitch`, `BudgetCurrency`, `CreateFlatCard`,
`ProfileDetailsCard`, `ProfileItemsFields`, `ListForm`, `links/*`, `RegisterCard`,
`login/user/page.tsx`, `flatmate/[id]/page.tsx`, `FlatmatePopover`. Depends on: 4, 5.

### 8. Pages share one container and one title scale, and no palette class is left

**Why.** Four page containers, five `<h2>` styles, several `<h1>` per page, and the rest of
the palette classes (header, menus, cards, badges, icons).

**What.** `PageContainer`, `PageTitle`, `SectionTitle` and `Badge` in `common/`; the last
palette classes become tokens; a check keeps it so.

**Done when**

- [ ] Each page has one `<h1>`; card titles are `<h2>`; the header no longer holds an `<h1>`
      on desktop next to the page's own.
- [ ] The menu items are declared once and the "active" style once.
- [ ] Icons take their colour from a `text-*` token class, not from the `color` prop.
- [ ] `npm --prefix client run check` fails on a palette colour class in `client/app` outside
      `components/ui/` (a script next to `i18n-check.mjs`, with a Jest test).
- [ ] Screenshots are re-recorded.

**Notes.** If the diff is too large, split in two PRs: layout and titles, then colours and the
check. Depends on: 5, 6, 7.

### 9. The app has a dark theme that follows the system, with a switch (if the product wants it)

**Why.** `.dark` values exist but are shadcn's defaults and nothing turns them on.

**What.** System, light or dark, chosen next to the language; remembered in a cookie read by
the server, like the language.

**Done when**

- [ ] `.dark` has values for every token of issue 5, each text pair at 4.5:1 or more.
- [ ] `layout.tsx` sets the class on `<html>` from the cookie; with "system", the theme follows
      `prefers-color-scheme` with no flash on load.
- [ ] A `ThemeSwitch` sits next to `LanguageSwitch`, with texts in both languages.
- [ ] The screenshot spec runs the pages in dark too.

**Notes.** No `next-themes`. Depends on: 8, and on the product owner's answer.

**Later, not filed now**: Tailwind 4 with the shadcn refresh ("new-york" style, `radix-ui`
package, `tw-animate-css`, `tailwind-merge` 3), as one PR with `npx @tailwindcss/upgrade`,
once issues 1 to 8 are done. One copy instead of two for the header, footer and expense list
(section "Other findings", responsive). An SVG logo.
