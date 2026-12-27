import { defaultLocale, locales } from "@/i18n/config";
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
	// brace would only fail when the screen is shown.
	it.each(messages)("%s is a valid ICU message", (_key, text) => {
		expect(text.trim()).not.toBe("");
		expect(() => new IntlMessageFormat(text, locale)).not.toThrow();
	});
});

// The variables ({name}) and tags (<link>) of a text.
const placeholders = (text: string) =>
	[...text.matchAll(/\{(\w+)|<\/?(\w+)>/g)]
		.map((match) => match[1] ?? match[2])
		.sort();

const reference = flatten(getMessages(defaultLocale));

describe.each(locales.filter((locale) => locale !== defaultLocale))(
	"messages of %s against the French ones",
	(locale) => {
		const translated = new Map(flatten(getMessages(locale)));

		it("has the same keys", () => {
			expect([...translated.keys()].sort()).toEqual(
				reference.map(([key]) => key).sort(),
			);
		});

		it.each(reference)("%s has the same variables and tags", (key, text) => {
			expect(placeholders(translated.get(key) ?? "")).toEqual(
				placeholders(text),
			);
		});
	},
);
