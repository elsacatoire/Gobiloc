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
