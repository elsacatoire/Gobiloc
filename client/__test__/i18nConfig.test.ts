import {
	hasInclusiveVariant,
	resolveLocale,
	resolveWritingStyle,
} from "@/i18n/config";

describe("resolveLocale", () => {
	it("keeps the locale the user chose", () => {
		expect(resolveLocale("en", "fr-FR,fr;q=0.9")).toBe("en");
	});

	it("ignores a cookie that is not a known locale", () => {
		expect(resolveLocale("xx", "en")).toBe("en");
	});

	it("follows the languages of the browser, by preference", () => {
		expect(resolveLocale(undefined, "de-DE,en-US;q=0.8,fr;q=0.5")).toBe("en");
		expect(resolveLocale(undefined, "fr;q=0.5,en;q=0.9")).toBe("en");
	});

	it("skips a language the browser refuses", () => {
		expect(resolveLocale(undefined, "en;q=0,fr;q=0.1")).toBe("fr");
	});

	it("falls back to French", () => {
		expect(resolveLocale(undefined, "de,es;q=0.8")).toBe("fr");
		expect(resolveLocale(undefined, null)).toBe("fr");
		expect(resolveLocale(undefined)).toBe("fr");
	});
});

describe("resolveWritingStyle", () => {
	it("keeps the writing style the user chose", () => {
		expect(resolveWritingStyle("inclusive")).toBe("inclusive");
		expect(resolveWritingStyle("standard")).toBe("standard");
	});

	it("falls back to the standard style", () => {
		expect(resolveWritingStyle("xx")).toBe("standard");
		expect(resolveWritingStyle("")).toBe("standard");
		expect(resolveWritingStyle(undefined)).toBe("standard");
		expect(resolveWritingStyle(null)).toBe("standard");
	});
});

describe("hasInclusiveVariant", () => {
	it("is true for French only", () => {
		expect(hasInclusiveVariant("fr")).toBe(true);
		expect(hasInclusiveVariant("en")).toBe(false);
	});
});
