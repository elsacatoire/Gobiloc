import { defineConfig, devices } from "@playwright/test";

// To use a browser already on the machine instead of Playwright's own.
const launchOptions = process.env.E2E_BROWSER_PATH
	? { executablePath: process.env.E2E_BROWSER_PATH }
	: {};

// The tests drive a stack that already runs (`docker compose up`, or `make dev`):
// they start nothing themselves.
export default defineConfig({
	testDir: "./tests",
	timeout: 120_000,
	expect: {
		// Generous: `next dev` compiles a page the first time it is opened.
		timeout: 30_000,
		toHaveScreenshot: {
			fullPage: true,
			// Hides what only `next dev` draws.
			stylePath: "./tests/visual.css",
		},
	},
	// One folder per system: a page is not drawn the same on Linux and on macOS.
	// Only `linux` is kept in the repository (see README.md).
	snapshotPathTemplate: "{testDir}/__screenshots__/{platform}/{arg}{ext}",
	retries: 0,
	workers: 1,
	reporter: "list",
	use: {
		baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
		// The tests read the French texts: the app follows the language of the browser.
		locale: "fr-FR",
		trace: "off",
		screenshot: "only-on-failure",
	},
	projects: [
		{
			name: "chromium",
			testIgnore: "visual.spec.ts",
			use: { ...devices["Desktop Chrome"], launchOptions },
		},
		{
			name: "visual",
			testMatch: "visual.spec.ts",
			use: {
				...devices["Desktop Chrome"],
				launchOptions,
				// Dates are written in the time of the browser.
				timezoneId: "Europe/Paris",
			},
		},
	],
});
