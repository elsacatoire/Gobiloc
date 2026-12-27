import { defaultLocale, inclusiveLocales, locales } from "@/i18n/config";
import { getMessages, inclusiveOverlays } from "@/i18n/messages";
import { type Catalog, mergeCatalog } from "@/i18n/messages/merge";
import { IntlMessageFormat } from "intl-messageformat";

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

describe("mergeCatalog", () => {
	const base = {
		title: "Les colocs",
		flatmates: {
			empty: "Aucun colocataire trouvé.",
			count: "{count} colocataires",
			former: { label: "Ancien colocataire" },
		},
	};

	it("replaces only the texts the overlay holds, at any depth", () => {
		const merged = mergeCatalog(base, {
			flatmates: {
				empty: "Aucun·e colocataire trouvé·e.",
				former: { label: "Ancien·ne colocataire" },
			},
		});

		expect(merged).toEqual({
			title: "Les colocs",
			flatmates: {
				empty: "Aucun·e colocataire trouvé·e.",
				count: "{count} colocataires",
				former: { label: "Ancien·ne colocataire" },
			},
		});
	});

	it("gives the base texts for an empty overlay", () => {
		expect(mergeCatalog(base, {})).toEqual(base);
	});

	it("does not change the base", () => {
		const copy = JSON.parse(JSON.stringify(base));
		mergeCatalog(base, { flatmates: { empty: "Aucun·e colocataire." } });

		expect(base).toEqual(copy);
	});
});

describe("getMessages with a writing style", () => {
	it("gives the base catalog by default", () => {
		expect(getMessages("fr")).toBe(getMessages("fr", "standard"));
	});

	it("gives the base catalog to a language that has no variant", () => {
		expect(getMessages("en", "inclusive")).toBe(getMessages("en"));
	});

	it.each(inclusiveLocales)(
		"merges the overlay of %s over its base",
		(locale) => {
			expect(getMessages(locale, "inclusive")).toEqual(
				mergeCatalog(getMessages(locale), inclusiveOverlays[locale]),
			);
		},
	);

	it("gives the inclusive form of a French text that has one", () => {
		expect(getMessages("fr").home.flatmates.empty).toBe(
			"Aucun colocataire trouvé.",
		);
		expect(getMessages("fr", "inclusive").home.flatmates.empty).toBe(
			"Aucun·e colocataire trouvé·e.",
		);
	});

	it.each(inclusiveLocales)(
		"keeps every key of %s in the inclusive style",
		(locale) => {
			expect(
				flatten(getMessages(locale, "inclusive")).map(([key]) => key),
			).toEqual(flatten(getMessages(locale)).map(([key]) => key));
		},
	);
});

// What is wrong in an overlay: a text may only replace a text of the base, and
// must keep its variables and tags.
const overlayProblems = (base: Catalog, overlay: Catalog, locale: string) => {
	const baseTexts = new Map(flatten(base));

	return flatten(overlay).flatMap(([key, text]) => {
		const baseText = baseTexts.get(key);
		if (baseText === undefined) {
			return [`${key} is not a text of the base catalog`];
		}
		if (text.trim() === "") {
			return [`${key} is empty`];
		}
		try {
			new IntlMessageFormat(text, locale);
		} catch {
			return [`${key} is not a valid ICU message`];
		}
		return placeholders(text).join() === placeholders(baseText).join()
			? []
			: [`${key} does not have the variables and tags of the base text`];
	});
};

describe("overlayProblems", () => {
	const base = {
		home: {
			greeting: "Bienvenue {name}",
			terms: "Lire <link>les conditions</link>.",
			flatmates: { empty: "Aucun colocataire trouvé." },
		},
	};

	it("accepts an empty overlay and a text that keeps its placeholders", () => {
		expect(overlayProblems(base, {}, "fr")).toEqual([]);
		expect(
			overlayProblems(
				base,
				{
					home: {
						greeting: "Bienvenu·e {name}",
						flatmates: { empty: "Aucun·e colocataire trouvé·e." },
					},
				},
				"fr",
			),
		).toEqual([]);
	});

	it("reports a key that is not in the base", () => {
		expect(
			overlayProblems(base, { home: { welcome: "Bienvenu·e" } }, "fr"),
		).toEqual(["home.welcome is not a text of the base catalog"]);
	});

	it("reports a text put where the base has a group, and the reverse", () => {
		expect(
			overlayProblems(base, { home: { flatmates: "Colocataires" } }, "fr"),
		).toEqual(["home.flatmates is not a text of the base catalog"]);
		expect(
			overlayProblems(base, { home: { greeting: { short: "Salut" } } }, "fr"),
		).toEqual(["home.greeting.short is not a text of the base catalog"]);
	});

	it("reports a changed variable or tag", () => {
		expect(
			overlayProblems(
				base,
				{
					home: {
						greeting: "Bienvenu·e {firstName}",
						terms: "Lire <b>les conditions</b>.",
					},
				},
				"fr",
			),
		).toEqual([
			"home.greeting does not have the variables and tags of the base text",
			"home.terms does not have the variables and tags of the base text",
		]);
	});

	it("reports an empty or invalid text", () => {
		expect(
			overlayProblems(
				base,
				{ home: { greeting: " ", terms: "Lire <link>les conditions." } },
				"fr",
			),
		).toEqual([
			"home.greeting is empty",
			"home.terms is not a valid ICU message",
		]);
	});
});

describe.each(inclusiveLocales)("inclusive overlay of %s", (locale) => {
	it("only replaces texts of the base, with the same variables and tags", () => {
		expect(
			overlayProblems(
				getMessages(locale),
				inclusiveOverlays[locale] as Catalog,
				locale,
			),
		).toEqual([]);
	});
});

// What breaks the typography rules of .claude/rules/writing.md in a text.
const typographyProblems = (text: string, locale: string) => {
	const problems: string[] = [];
	if (/['‘]/.test(text)) problems.push("straight or opening apostrophe");
	if (text.includes("...")) problems.push("three dots");
	if (/ {2}|^\s|\s$/.test(text)) problems.push("extra space");
	if (/<\w+>\s|\s<\/\w+>/.test(text)) problems.push("space inside a tag");
	if (locale === "fr") {
		if (/[^\u00a0][:;!?]|^[:;!?]/.test(text))
			problems.push("no non-breaking space before : ; ! ?");
		if (/«[^\u00a0]|[^\u00a0]»/.test(text))
			problems.push("no non-breaking space inside « »");
		if (/[“”]/.test(text)) problems.push("English quotation marks");
	} else if (/\s[:;!?]/.test(text)) {
		problems.push("space before : ; ! ?");
	}
	return problems;
};

describe("typographyProblems", () => {
	it("accepts texts that follow the rules", () => {
		expect(
			typographyProblems(
				"Tu n’as pas de compte\u00a0? <link>Créer un compte</link>",
				"fr",
			),
		).toEqual([]);
		expect(
			typographyProblems("«\u00a0Supprimer\u00a0»\u00a0: oui…", "fr"),
		).toEqual([]);
		expect(typographyProblems("Don’t have one? “Yes”: no…", "en")).toEqual([]);
	});

	it("reports each broken rule", () => {
		expect(typographyProblems("Tu n'as pas de compte ?", "fr")).toEqual([
			"straight or opening apostrophe",
			"no non-breaking space before : ; ! ?",
		]);
		expect(typographyProblems("Chargement...", "fr")).toEqual(["three dots"]);
		expect(typographyProblems("à<link> Gobiloc</link> ", "fr")).toEqual([
			"extra space",
			"space inside a tag",
		]);
		expect(typographyProblems("« Oui » ou “non”", "fr")).toEqual([
			"no non-breaking space inside « »",
			"English quotation marks",
		]);
		expect(typographyProblems("Copied !", "en")).toEqual([
			"space before : ; ! ?",
		]);
	});
});

describe.each(locales)("typography of %s", (locale) => {
	const problemsOf = (catalog: Catalog) =>
		flatten(catalog).flatMap(([key, text]) =>
			typographyProblems(text, locale).map((problem) => `${key}: ${problem}`),
		);

	it("follows the writing rules", () => {
		expect(problemsOf(getMessages(locale))).toEqual([]);
	});

	if ((inclusiveLocales as readonly string[]).includes(locale)) {
		it("follows the writing rules in the inclusive overlay", () => {
			expect(
				problemsOf(
					inclusiveOverlays[
						locale as (typeof inclusiveLocales)[number]
					] as Catalog,
				),
			).toEqual([]);
		});
	}
});
