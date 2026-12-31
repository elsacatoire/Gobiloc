import { type Page, expect, test } from "@playwright/test";

// Screenshots of the main pages, in a phone size and a desktop size, compared
// with the images of `__screenshots__/`. The pages show the demo data
// (`seed_demo`): the accounts are seeded before the run, with the password
// given in E2E_DEMO_PASSWORD.
const password = process.env.E2E_DEMO_PASSWORD ?? "";
const withFlat = "alice@demo.gobiloc.test";
const withoutFlat = "dave@demo.gobiloc.test";

const phone = { width: 390, height: 844 };
const desktop = { width: 1280, height: 800 };

// The two ways to get the dark theme: a dark device, or the choice of the user.
const looks = {
	phone: { viewport: phone },
	desktop: { viewport: desktop },
	"phone-dark": { viewport: phone, colorScheme: "dark" as const },
	"desktop-dark": { viewport: desktop, theme: "dark" },
};

// What changes from one run to the next is pinned: the clock of the browser,
// and the dates that come from the day the seed runs.
const NOW = "2026-12-15T12:00:00+01:00";
const pinnedDates: Record<string, string> = {
	updated_at: "2026-12-10T10:00:00Z",
	away_until: "2026-12-22",
	date_joined: "2026-12-01T10:00:00Z",
};

const pinDates = (value: unknown): unknown => {
	if (Array.isArray(value)) {
		return value.map(pinDates);
	}
	if (value && typeof value === "object") {
		return Object.fromEntries(
			Object.entries(value).map(([key, item]) => [
				key,
				key in pinnedDates && typeof item === "string"
					? pinnedDates[key]
					: pinDates(item),
			]),
		);
	}
	return value;
};

test.beforeEach(async ({ page }) => {
	await page.clock.setFixedTime(new Date(NOW));
	await page.route("**/api/v1/**", async (route) => {
		if (route.request().method() !== "GET") {
			return route.fallback();
		}
		const response = await route.fetch();
		const type = response.headers()["content-type"] ?? "";
		if (!type.includes("application/json")) {
			return route.fulfill({ response });
		}
		return route.fulfill({ response, json: pinDates(await response.json()) });
	});
});

// One login per account and per run: the API limits the logins on one account
// (10 per hour). The next tests start with the session of the first one.
const sessions = new Map<string, Record<string, string>>();

const logIn = async (page: Page, email: string) => {
	const session = sessions.get(email);
	if (session) {
		await page.addInitScript((items) => {
			if (!localStorage.getItem("authTokens")) {
				for (const [key, item] of Object.entries(items)) {
					localStorage.setItem(key, item);
				}
			}
		}, session);
		await page.goto("/");
	} else {
		expect(
			password,
			"E2E_DEMO_PASSWORD is empty: seed the demo data and give its password",
		).not.toBe("");
		await page.goto("/login/user");
		await page.getByLabel("E-mail").fill(email);
		await page.getByLabel("Mot de passe").fill(password);
		await page.getByRole("button", { name: "Se connecter" }).click();
	}
	await expect(page.getByRole("heading", { name: /^Bonjour/ })).toBeVisible();
	if (!session) {
		sessions.set(email, await page.evaluate(() => ({ ...localStorage })));
	}
};

for (const [look, { theme, ...use }] of Object.entries<{
	viewport: { width: number; height: number };
	colorScheme?: "dark";
	theme?: string;
}>(looks)) {
	test.describe(look, () => {
		test.use(use);

		test.beforeEach(async ({ context, baseURL }) => {
			if (theme) {
				await context.addCookies([
					{ name: "theme", value: theme, url: baseURL },
				]);
			}
		});

		// Soft: a page that changed does not hide the ones after it.
		const shoot = async (page: Page, name: string) => {
			await page.waitForLoadState("networkidle");
			// One title per page, the one a screen reader starts from.
			await expect.soft(page.getByRole("heading", { level: 1 })).toHaveCount(1);
			// Away from the button it clicked last: no hover style in the picture.
			await page.mouse.move(0, 0);
			await page.evaluate(() => document.fonts.ready);
			// The selects of the desktop footer are masked: Chromium does not
			// draw the text of a native select the same way on each run (seen in
			// CI: the same 228 pixels, on every page). The same switches are
			// in the picture of the welcome page, unmasked.
			await expect.soft(page).toHaveScreenshot(`${name}-${look}.png`, {
				mask: [page.locator("footer select")],
			});
		};

		test("pages open to everyone", async ({ page }) => {
			await page.goto("/login");
			await expect(
				page.getByRole("link", { name: "Se connecter" }),
			).toBeVisible();
			await shoot(page, "login");

			await page.goto("/login/user");
			await expect(
				page.getByRole("button", { name: "Se connecter" }),
			).toBeVisible();
			await shoot(page, "login-user");

			await page.goto("/register");
			await expect(
				page.getByRole("button", { name: "Créer mon compte" }),
			).toBeVisible();
			await shoot(page, "register");
		});

		test("home of an account without a flat", async ({ page }) => {
			await logIn(page, withoutFlat);
			await expect(
				page.getByRole("button", { name: "Créer la colocation" }),
			).toBeVisible();
			await shoot(page, "home-without-flat");
		});

		test("pages of an account in a flat", async ({ page }) => {
			await logIn(page, withFlat);
			await expect(page.getByText("Demo checklist")).toBeVisible();
			await expect(page.getByText("demo-bob").first()).toBeVisible();
			await shoot(page, "home-with-flat");

			await page.goto("/list");
			const list = page.getByRole("link", { name: /Demo checklist/ });
			await expect(list).toBeVisible();
			await shoot(page, "lists");

			await list.click();
			await expect(page).toHaveURL(/\/list\/\d+$/);
			await expect(page.getByText("Take the bins out")).toBeVisible();
			await shoot(page, "list");

			await page.goto("/budget");
			await expect(
				page.getByText("Groceries").filter({ visible: true }).first(),
			).toBeVisible();
			await shoot(page, "budget");

			await page.goto("/profile");
			await expect(
				page.getByText(withFlat).filter({ visible: true }).first(),
			).toBeVisible();
			await shoot(page, "profile");

			await page.goto("/gobiloc");
			await expect(page.getByRole("heading").first()).toBeVisible();
			await shoot(page, "gobiloc");
		});
	});
}
