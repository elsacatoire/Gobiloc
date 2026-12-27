/**
 * @jest-environment node
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
	checkIndex,
	checkUsage,
	checkValues,
	checkVariant,
	compareLocales,
	extractUsage,
	flatten,
	formatIssue,
	patternToRegExp,
	placeholders,
	runChecks,
} from "../scripts/i18n-check-lib.mjs";

type Issue = { file: string; key: string; message: string };

const lines = (issues: Issue[]) => issues.map(formatIssue);

const locale = (
	directory: string,
	namespaces: Record<string, unknown>,
	variants: Record<string, Record<string, unknown>> = {},
) => ({ directory, namespaces, variants });

describe("flatten and placeholders", () => {
	it("gives one full key per text", () => {
		expect([...flatten({ a: "A", b: { c: "C", d: { e: "E" } } })]).toEqual([
			["a", "A"],
			["b.c", "C"],
			["b.d.e", "E"],
		]);
	});

	it("lists the variables and the tags of a text", () => {
		expect(
			placeholders("{count, plural, one {# task} other {# tasks}} of {name}"),
		).toEqual(["count", "name"]);
		expect(placeholders("Read <link>the terms</link>")).toEqual([
			"link",
			"link",
		]);
	});
});

describe("checkValues", () => {
	it("reports empty texts and values that are not texts", () => {
		const issues = checkValues("fr", {
			home: { title: "Accueil", empty: " ", count: 3, list: ["a"] },
		});

		expect(lines(issues)).toEqual([
			"fr/home.json  empty  is empty",
			"fr/home.json  count  is not a text",
			"fr/home.json  list  is not a text",
		]);
	});
});

describe("compareLocales", () => {
	const fr = locale("fr", {
		home: {
			title: "Bonjour {name}",
			terms: "Lire <link>les conditions</link>",
		},
		lists: { title: "Listes" },
	});

	it("accepts a locale with the same keys, variables and tags", () => {
		const en = locale("en", {
			home: { title: "Hello {name}", terms: "Read <link>the terms</link>" },
			lists: { title: "Lists" },
		});

		expect(compareLocales(fr, en, "fr")).toEqual([]);
	});

	it("reports missing keys, extra keys and missing files", () => {
		const en = locale("en", {
			home: { title: "Hello {name}", extra: "Extra" },
			budget: { title: "Budget" },
		});

		expect(lines(compareLocales(fr, en, "fr"))).toEqual([
			"en/budget.json  file not in fr",
			"en/home.json  terms  missing (exists in fr)",
			"en/home.json  extra  not in fr: remove it, or add it there",
			"en/lists.json  missing file (exists in fr)",
		]);
	});

	it("reports a variable or a tag that changed", () => {
		const en = locale("en", {
			home: { title: "Hello {username}", terms: "Read the terms" },
			lists: { title: "Lists" },
		});

		expect(lines(compareLocales(fr, en, "fr"))).toEqual([
			"en/home.json  title  variables and tags differ from fr: username instead of name",
			"en/home.json  terms  variables and tags differ from fr: none instead of link, link",
		]);
	});
});

describe("checkVariant", () => {
	const base = { flatmates: { title: "Les colocs", empty: "Aucun {name}" } };

	it("accepts an overlay that holds a subset of the base keys", () => {
		const fr = locale(
			"fr",
			{ home: base },
			{ inclusive: { home: { flatmates: { empty: "Aucun·e {name}" } } } },
		);

		expect(checkVariant(fr, "inclusive")).toEqual([]);
	});

	it("reports a key, a file or a variable the base does not have", () => {
		const fr = locale(
			"fr",
			{ home: base },
			{
				inclusive: {
					home: { flatmates: { empty: "Aucun·e", other: "Autre" } },
					lists: { title: "Listes" },
				},
			},
		);

		expect(lines(checkVariant(fr, "inclusive"))).toEqual([
			"fr/inclusive/home.json  flatmates.empty  variables and tags differ from the base: none instead of name",
			"fr/inclusive/home.json  flatmates.other  not in the base catalog: an overlay only replaces texts",
			"fr/inclusive/lists.json  no fr/lists.json to overlay",
		]);
	});
});

describe("checkIndex", () => {
	it("reports a namespace file that index.ts does not import", () => {
		const issues = checkIndex(
			"fr",
			{ home: {}, lists: {} },
			'import home from "./home.json";',
		);

		expect(lines(issues)).toEqual([
			"fr/lists.json  not imported in index.ts: its texts are never loaded",
		]);
	});
});

describe("extractUsage", () => {
	it("reads the keys of each translator with its namespace", () => {
		const usage = extractUsage(`
			const t = useTranslations("lists");
			const tCommon = useTranslations("common.nav");
			const tAll = await getTranslations();
			t("title");
			t.rich('create.terms', { link: () => null });
			tCommon(\`home\`);
			tAll("auth.login", { name });
		`);

		expect(usage.keys).toEqual([
			{ key: "lists.title", line: 5 },
			{ key: "lists.create.terms", line: 6 },
			{ key: "common.nav.home", line: 7 },
			{ key: "auth.login", line: 8 },
		]);
		expect(usage.patterns).toEqual([]);
		expect(usage.dynamic).toEqual([]);
	});

	it("turns a template key into a pattern", () => {
		const usage = extractUsage(`
			const t = useTranslations("lists");
			t(
				\`categories.\${getCategoryName({ id: list.category })}\`,
			);
			t(\`\${section}.title\`);
		`);

		expect(usage.patterns).toEqual([
			{ pattern: "lists.categories.*", line: 3 },
			{ pattern: "lists.*.title", line: 6 },
		]);
	});

	it("marks the namespace as dynamic when the key is not written in the call", () => {
		const usage = extractUsage(`
			const tErrors = useTranslations("errors");
			const t = useTranslations("lists");
			tErrors(error);
			t("categories." + name);
			<Child t={t} />;
		`);

		expect(usage.keys).toEqual([]);
		expect(usage.dynamic).toEqual([
			{ namespace: "errors", line: 4 },
			{ namespace: "lists", line: 5 },
			{ namespace: "lists", line: 6 },
		]);
	});

	it("uses the last translator declared before the call", () => {
		const usage = extractUsage(`
			function A() { const t = useTranslations("home"); return t("title"); }
			function B() { const t = useTranslations("lists"); return t("title"); }
		`);

		expect(usage.keys.map(({ key }) => key)).toEqual([
			"home.title",
			"lists.title",
		]);
	});

	it("ignores comments and functions that are not translators", () => {
		const usage = extractUsage(`
			// const t = useTranslations("home"); t("inComment")
			/* t("inBlock") */
			const t = useTranslations("home");
			const url = "https://example.com"; // t("afterCode")
			split("notATranslator");
			t("title");
		`);

		expect(usage.keys).toEqual([{ key: "home.title", line: 7 }]);
	});

	it("reports a namespace that is not a plain string", () => {
		const usage = extractUsage("const t = useTranslations(namespace);");

		expect(usage.unknown).toEqual([{ line: 1 }]);
	});

	it("collects the strings that look like a key", () => {
		const usage = extractUsage(
			`throw new AppError("listFetchFailed"); const a = 'a.b'; const c = "not a key";`,
		);

		expect([...usage.literals]).toEqual(["listFetchFailed", "a.b"]);
	});
});

describe("patternToRegExp", () => {
	it("matches one or more segments for a star", () => {
		const test = patternToRegExp("lists.categories.*");

		expect(test.test("lists.categories.cleaning")).toBe(true);
		expect(test.test("lists.categories.a.b")).toBe(true);
		expect(test.test("lists.categories")).toBe(false);
		expect(test.test("listsXcategories.cleaning")).toBe(false);
	});
});

describe("checkUsage", () => {
	const keys = new Set([
		"home.title",
		"lists.categories.cleaning",
		"lists.categories.shopping",
		"errors.notFound",
		"errors.unknown",
	]);
	const catalogFile = (key: string) => `fr/${key.split(".")[0]}.json`;
	const usageOf = (source: string) => ({
		file: "app/page.tsx",
		usage: extractUsage(source),
	});

	it("accepts a catalog whose keys are all read", () => {
		const usages = [
			usageOf(`
				const t = useTranslations("home");
				const tLists = useTranslations("lists");
				const tErrors = useTranslations("errors");
				t("title");
				tLists(\`categories.\${name}\`);
				tErrors(error);
				setError("notFound");
				return "unknown";
			`),
		];

		expect(checkUsage({ keys, usages, catalogFile })).toEqual([]);
	});

	it("reports keys that the code does not read", () => {
		const usages = [
			usageOf(`
				const tErrors = useTranslations("errors");
				tErrors(error);
				setError("notFound");
				const title = "title";
			`),
		];

		// "title" is a string of the code, but no translator of "home" takes a
		// variable: home.title is not excused by it.
		expect(lines(checkUsage({ keys, usages, catalogFile }))).toEqual([
			"fr/errors.json  errors.unknown  not used in the code: remove it from every locale",
			"fr/home.json  home.title  not used in the code: remove it from every locale",
			"fr/lists.json  lists.categories.cleaning  not used in the code: remove it from every locale",
			"fr/lists.json  lists.categories.shopping  not used in the code: remove it from every locale",
		]);
	});

	it("reports keys and patterns that the catalog does not have", () => {
		const usages = [
			usageOf(`const t = useTranslations("home");
				t("title");
				t("missing");
				t(\`tabs.\${name}\`);`),
		];

		const issues = checkUsage({
			keys: new Set(["home.title"]),
			usages,
			catalogFile,
		});

		expect(lines(issues)).toEqual([
			"app/page.tsx:3  home.missing  used in the code, missing from the catalog",
			"app/page.tsx:4  home.tabs.*  used in the code, no key of the catalog matches",
		]);
	});

	it("excuses the keys of usedElsewhere, and reports an entry that excuses nothing", () => {
		const issues = checkUsage({
			keys: new Set(["errors.api.expired", "home.title"]),
			usages: [usageOf(`const t = useTranslations("home"); t("title");`)],
			usedElsewhere: [
				{ pattern: "errors.api.*", reason: "built from the API code" },
				{ pattern: "home.*", reason: "stale" },
			],
			catalogFile,
		});

		expect(lines(issues)).toEqual([
			"scripts/i18n-check.config.mjs  home.*  usedElsewhere entry that excuses no key: remove it from the list",
		]);
	});

	it("reports a translator whose namespace cannot be followed", () => {
		const issues = checkUsage({
			keys: new Set(),
			usages: [usageOf("const t = useTranslations(namespace);")],
			catalogFile,
		});

		expect(lines(issues)).toEqual([
			"app/page.tsx:1  the namespace of useTranslations is not a plain string: the check cannot follow it",
		]);
	});
});

describe("runChecks on a project folder", () => {
	let root: string;

	const write = (file: string, content: unknown) => {
		const target = path.join(root, file);
		fs.mkdirSync(path.dirname(target), { recursive: true });
		fs.writeFileSync(
			target,
			typeof content === "string" ? content : JSON.stringify(content),
		);
	};

	const run = () =>
		runChecks({
			root,
			messagesDir: "i18n/messages",
			referenceLocale: "fr",
			ignoredSources: ["__test__"],
		});

	beforeEach(() => {
		root = fs.mkdtempSync(path.join(os.tmpdir(), "i18n-check-"));
		write("i18n/messages/fr/home.json", {
			title: "Bonjour {name}",
			flatmates: { empty: "Aucun colocataire" },
		});
		write("i18n/messages/en/home.json", {
			title: "Hello {name}",
			flatmates: { empty: "No flatmate" },
		});
		write("i18n/messages/fr/index.ts", 'import home from "./home.json";');
		write("i18n/messages/en/index.ts", 'import home from "./home.json";');
		write(
			"app/page.tsx",
			`const t = useTranslations("home");
			t("title", { name });
			t("flatmates.empty");`,
		);
		// Ignored folders are not read.
		write(
			"__test__/page.test.tsx",
			'const t = useTranslations("home"); t("no");',
		);
		write(
			"node_modules/lib/index.js",
			'const t = useTranslations("x"); t("no");',
		);
	});

	afterEach(() => {
		fs.rmSync(root, { recursive: true, force: true });
	});

	it("passes on a consistent project", () => {
		expect(run()).toEqual({
			issues: [],
			summary: "2 keys, 2 locales (en, fr), 1 source files",
		});
	});

	it("passes with an overlay folder that holds a subset of the keys", () => {
		write("i18n/messages/fr/inclusive/home.json", {
			flatmates: { empty: "Aucun·e colocataire" },
		});

		expect(run().issues).toEqual([]);
	});

	it("reports an overlay key that the base does not have", () => {
		write("i18n/messages/fr/inclusive/home.json", {
			flatmates: { none: "Aucun·e colocataire", empty: "" },
		});

		expect(lines(run().issues)).toEqual([
			"i18n/messages/fr/inclusive/home.json  flatmates.empty  is empty",
			"i18n/messages/fr/inclusive/home.json  flatmates.none  not in the base catalog: an overlay only replaces texts",
		]);
	});

	it("reports every kind of problem with its file", () => {
		write("i18n/messages/fr/lists.json", { title: "Listes" });
		write("i18n/messages/en/home.json", { title: "Hello" });
		write("i18n/messages/en/broken.json", "{ not json");
		write(
			"app/page.tsx",
			'const t = useTranslations("home"); t("title"); t("gone");',
		);

		const report = lines(run().issues);

		expect(report).toHaveLength(8);
		expect(report[0]).toMatch(
			/^i18n\/messages\/en\/broken\.json {2}invalid JSON: /,
		);
		expect(report.slice(1)).toEqual([
			"i18n/messages/en/home.json  title  variables and tags differ from fr: none instead of name",
			"i18n/messages/en/home.json  flatmates.empty  missing (exists in fr)",
			"i18n/messages/en/lists.json  missing file (exists in fr)",
			"i18n/messages/fr/lists.json  not imported in index.ts: its texts are never loaded",
			"app/page.tsx:1  home.gone  used in the code, missing from the catalog",
			"i18n/messages/fr/home.json  home.flatmates.empty  not used in the code: remove it from every locale",
			"i18n/messages/fr/lists.json  lists.title  not used in the code: remove it from every locale",
		]);
	});

	it("reports a missing reference locale", () => {
		fs.rmSync(path.join(root, "i18n/messages/fr"), { recursive: true });

		expect(lines(run().issues)).toEqual([
			"i18n/messages/fr  the folder of the reference locale is missing",
		]);
	});
});
