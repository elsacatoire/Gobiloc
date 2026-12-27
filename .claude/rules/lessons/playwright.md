# Lessons: Playwright (`e2e/`)

- Screenshots are compared only with images made in the same system and browser build: record
  and compare in the Playwright Docker image, keep one folder per system
  (`snapshotPathTemplate` with `{platform}`) and commit only `linux`. An image made on macOS
  never matches CI. (#212, 2026-12-27)
- `playwright test` empties `test-results/` when it starts: in CI, upload the diff images
  before any step that runs Playwright again. (#212, 2026-12-27)
- A value the server takes from the day it runs cannot be fixed with `page.clock`: rewrite the
  field in the answer of the API with `page.route` + `route.fetch()`, rather than masking an
  element by its CSS classes, which a restyling moves. (#212, 2026-12-27)
- Chromium does not draw the text of a native `<select>` the same way on each run: two runs of the
  same code differed by the same 228 pixels on every desktop page (the two selects of the footer).
  Mask such an element (`mask: [locator]`) and keep one unmasked copy on one page. Have CI upload
  the diff images when a fresh recording is not steady: the cause shows at once. (#212, 2026-12-28)
