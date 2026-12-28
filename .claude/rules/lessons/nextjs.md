# Lessons: Next.js, npm, Biome

- Biome must ignore `.next/` and `coverage/` (`files.ignore` in `client/biome.json`), or
  `format:check` fails after a build or a test run with coverage. (CI setup, 2026-12)
- `npm ci` needs `package-lock.json` in sync with `package.json`, optional platform packages
  included (`fsevents` on macOS): a lockfile written on another system can miss them and break
  the install. After changing a dependency, run `npm install` and commit the lockfile.
  (CI setup, 2026-12)
- `package-lock.json` follows the indentation of `package.json` (tabs here). Do not reformat
  one without the other, or the next `npm install` rewrites the whole lockfile.
  (CI setup, 2026-12)
- Do not run `npm run check` (or `next build`) while `next dev` runs in the same folder: both
  write `.next/`, and the dev server then answers 500 ("Cannot find module './682.js'"). Stop
  the dev server, or run `typecheck`, `lint`, `format:check` and `test` one by one.
  (issue #100, 2026-12-24)
- `jest.mock("@/…")` needs the alias in `moduleNameMapper` (`jest.config.ts`). Plain imports
  work without it, because the compiler rewrites them, so the gap only shows on the first
  mock. (issue #101, 2026-12-24)
- Next.js 16 has no `next lint`: the script is `eslint .` with a flat config
  (`eslint.config.mjs`) that spreads `eslint-config-next/core-web-vitals`, and ESLint 9 or
  later. (issue #104, 2026-12-24)
- A Next.js upgrade can make `next build` rewrite `tsconfig.json`, without the project's
  formatting. `npm run check` formats before it builds, so it passes locally and Biome fails
  in CI: after an upgrade, build once, run `npm run format`, and commit. (issue #104,
  2026-12-24)
- The shadcn CLI (`npx shadcn@latest add <name>`, from `client/`) writes where the aliases of
  `components.json` say, resolved through the `paths` of `tsconfig.json` (`@/*` is `client/*`):
  `ui` is `@/app/components/ui` and `utils` is `@/app/lib/utils`. An alias that points to a
  folder that does not exist does not fail: the CLI creates the folder and the import breaks.
  `add <name> --diff` shows what the registry would change and writes nothing. (issue #213,
  2026-12-27)
- jsdom has no `ResizeObserver`, which Radix uses (checkbox, popover): a test that renders one
  imports `__test__/helpers/resizeObserver.ts`, or the render fails with a bare `AggregateError`.
  (profile page, 2026-12-27)
- next-intl is published as ES modules only, and `next/jest` sets `transformIgnorePatterns`
  itself: a value in the Jest config is overwritten. Build the config with
  `createJestConfig(config)()` and replace the list afterwards (`client/jest.config.ts`).
  (issue #167, 2026-12-27)
- TypeScript checks the keys of a next-intl catalog, not the ICU syntax inside a text nor the
  variables of a translation: a test over the catalogs has to (`client/__test__/messages.test.ts`).
  (issues #167 and #168, 2026-12-27)
- An app that picks its language from `Accept-Language` turns English under Playwright, whose
  browser says `en-US`: set `locale` in the Playwright config. (issue #168, 2026-12-27)
- A branch of an ICU `plural` or `select` must not start with a word right after its brace
  (`one {Ce budget a # …}`): `i18n:check` reads `{word` as a variable and reports that the
  variables differ between languages. Start the branch with `#` or a variable
  (`one {# dépense dans ce budget…}`, `true {{name} …}`). (issue #205, 2026-12-27)
