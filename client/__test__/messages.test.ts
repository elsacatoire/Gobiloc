import { locales } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { IntlMessageFormat } from "intl-messageformat";

type Catalog = { [key: string]: string | Catalog };

// "namespace.section.key" → text, for every text of a catalog.
const flatten = (catalog: Catalog, prefix = ""): [string, string][] =>
	Object.entries(catalog).flatMap(([key, value]) =>
		typeof value === "string"
			? [[`${prefix}${key}`, value] as [string, string]]
			: flatten(value, `${prefix}${key}.`),
	);

describe.each(locales)("messages of %s", (locale) => {
	const messages = flatten(getMessages(locale));

	it("has texts", () => {
		expect(messages.length).toBeGreaterThan(0);
	});

	// TypeScript checks the keys, not the syntax inside a text: an unbalanced
	// brace would only fail when the screen is shown. Keys, variables and tags
	// are compared between languages by `npm run i18n:check`.
	it.each(messages)("%s is a valid ICU message", (_key, text) => {
		expect(text.trim()).not.toBe("");
		expect(() => new IntlMessageFormat(text, locale)).not.toThrow();
	});
});
