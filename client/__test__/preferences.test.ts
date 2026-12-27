import { applyAccountPreferences } from "@/i18n/preferences";
import { clearCookies } from "./helpers/cookies";

beforeEach(clearCookies);

describe("applyAccountPreferences", () => {
	it("copies the choices of the account to the cookies", () => {
		const changed = applyAccountPreferences({
			language: "en",
			writing_style: "inclusive",
		});

		expect(changed).toBe(true);
		expect(document.cookie).toContain("locale=en");
		expect(document.cookie).toContain("writing=inclusive");
	});

	it("leaves the cookies alone when the account has no choice", () => {
		document.cookie = "locale=en; path=/";

		const changed = applyAccountPreferences({
			language: null,
			writing_style: null,
		});

		expect(changed).toBe(false);
		expect(document.cookie).toBe("locale=en");
	});

	it("copies one choice without the other", () => {
		document.cookie = "locale=en; path=/";

		const changed = applyAccountPreferences({
			language: null,
			writing_style: "inclusive",
		});

		expect(changed).toBe(true);
		expect(document.cookie).toContain("locale=en");
		expect(document.cookie).toContain("writing=inclusive");
	});

	it("says nothing changed when the cookies already hold the choices", () => {
		document.cookie = "locale=en; path=/";
		document.cookie = "writing=inclusive; path=/";

		expect(
			applyAccountPreferences({ language: "en", writing_style: "inclusive" }),
		).toBe(false);
	});

	it("ignores a value this client does not know", () => {
		const changed = applyAccountPreferences({
			language: "de",
			writing_style: "neutral",
		});

		expect(changed).toBe(false);
		expect(document.cookie).toBe("");
	});
});
