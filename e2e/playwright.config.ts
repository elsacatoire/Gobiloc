import { defineConfig, devices } from "@playwright/test";

// The test drives a stack that already runs (`docker compose up`, or `make dev`):
// it starts nothing itself.
export default defineConfig({
	testDir: "./tests",
	timeout: 120_000,
	// Generous: `next dev` compiles a page the first time it is opened.
	expect: { timeout: 30_000 },
	retries: 0,
	workers: 1,
	reporter: "list",
	use: {
		baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
		// The test reads the French texts: the app follows the language of the browser.
		locale: "fr-FR",
		trace: "off",
		screenshot: "only-on-failure",
	},
	projects: [
		{
			name: "chromium",
			use: {
				...devices["Desktop Chrome"],
				// To use a browser already on the machine instead of Playwright's own.
				launchOptions: process.env.E2E_BROWSER_PATH
					? { executablePath: process.env.E2E_BROWSER_PATH }
					: {},
			},
		},
	],
});
