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
- The shadcn CLI (`npx shadcn@latest add <name>`, from `client/`) writes to `client/components/ui/`
  and imports `@/lib/utils`, because of the aliases of `components.json`: move the file to
  `app/components/ui/` and change the import to `@/app/lib/utils`, like the other files there.
  (flatmate popover, 2026-12-27)
- jsdom has no `ResizeObserver`, which Radix uses (checkbox, popover): a test that renders one
  imports `__test__/helpers/resizeObserver.ts`, or the render fails with a bare `AggregateError`.
  (profile page, 2026-12-27)
