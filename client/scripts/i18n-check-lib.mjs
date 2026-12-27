// The logic of `npm run i18n:check` (see docs/i18n.md, "Checks"). Plain Node,
// no dependency: it reads the catalogs as JSON files and the source as text.
//
// An issue is { file, key, message }: where to look, which key, what is wrong.

import fs from "node:fs";
import path from "node:path";

const SOURCE_FILE = /\.(ts|tsx|js|jsx|mjs)$/;

const isObject = (value) =>
	typeof value === "object" && value !== null && !Array.isArray(value);

// "section.key" → text, for every text of a catalog. A value that is neither
// a text nor a group of texts is kept as it is, for checkValues.
export const flatten = (catalog, prefix = "") => {
	const texts = new Map();
	for (const [key, value] of Object.entries(catalog)) {
		if (isObject(value)) {
			for (const entry of flatten(value, `${prefix}${key}.`)) {
				texts.set(...entry);
			}
		} else {
			texts.set(`${prefix}${key}`, value);
		}
	}
	return texts;
};

// The variables ({name}) and tags (<link>) of a text, sorted.
export const placeholders = (text) =>
	[...text.matchAll(/\{(\w+)|<\/?(\w+)>/g)]
		.map((match) => match[1] ?? match[2])
		.sort();

const readJsonFiles = (directory, issues, relativeTo) => {
	const namespaces = {};
	for (const name of fs.readdirSync(directory).sort()) {
		if (!name.endsWith(".json")) {
			continue;
		}
		const file = path.join(directory, name);
		try {
			namespaces[name.slice(0, -".json".length)] = JSON.parse(
				fs.readFileSync(file, "utf8"),
			);
		} catch (error) {
			issues.push({
				file: path.relative(relativeTo, file),
				key: "",
				message: `invalid JSON: ${error.message}`,
			});
		}
	}
	return namespaces;
};

const subDirectories = (directory) =>
	fs
		.readdirSync(directory, { withFileTypes: true })
		.filter((entry) => entry.isDirectory())
		.map((entry) => entry.name)
		.sort();

// Reads <messagesDir>/<locale>/<namespace>.json, and the variants of a locale
// in <messagesDir>/<locale>/<variant>/<namespace>.json (an overlay: a subset
// of the keys of the locale, see checkVariant).
// → { [locale]: { directory, namespaces, variants: { [variant]: namespaces } } }
export const readCatalogs = (messagesDir, issues, relativeTo = messagesDir) => {
	const catalogs = {};
	for (const locale of subDirectories(messagesDir)) {
		const directory = path.join(messagesDir, locale);
		const variants = {};
		for (const variant of subDirectories(directory)) {
			variants[variant] = readJsonFiles(
				path.join(directory, variant),
				issues,
				relativeTo,
			);
		}
		catalogs[locale] = {
			directory: path.relative(relativeTo, directory),
			namespaces: readJsonFiles(directory, issues, relativeTo),
			variants,
		};
	}
	return catalogs;
};

const fileOf = (directory, namespace) =>
	path.join(directory, `${namespace}.json`);

// Every text must be a non-empty string.
export const checkValues = (directory, namespaces) => {
	const issues = [];
	for (const [namespace, catalog] of Object.entries(namespaces)) {
		const file = fileOf(directory, namespace);
		if (!isObject(catalog)) {
			issues.push({ file, key: "", message: "the file is not an object" });
			continue;
		}
		for (const [key, value] of flatten(catalog)) {
			if (typeof value !== "string") {
				issues.push({ file, key, message: "is not a text" });
			} else if (value.trim() === "") {
				issues.push({ file, key, message: "is empty" });
			}
		}
	}
	return issues;
};

const samePlaceholders = (text, referenceText) =>
	typeof text !== "string" ||
	typeof referenceText !== "string" ||
	placeholders(text).join() === placeholders(referenceText).join();

const describePlaceholders = (text) => placeholders(text).join(", ") || "none";

// A locale must have the namespaces, the keys, the variables and the tags of
// the reference locale, and nothing more.
export const compareLocales = (reference, locale, referenceName) => {
	const issues = [];
	const namespaces = new Set([
		...Object.keys(reference.namespaces),
		...Object.keys(locale.namespaces),
	]);
	for (const namespace of [...namespaces].sort()) {
		const file = fileOf(locale.directory, namespace);
		const expected = reference.namespaces[namespace];
		const actual = locale.namespaces[namespace];
		if (actual === undefined) {
			issues.push({
				file,
				key: "",
				message: `missing file (exists in ${referenceName})`,
			});
			continue;
		}
		if (expected === undefined) {
			issues.push({
				file,
				key: "",
				message: `file not in ${referenceName}`,
			});
			continue;
		}
		const expectedTexts = flatten(expected);
		const actualTexts = flatten(actual);
		for (const [key, text] of expectedTexts) {
			if (!actualTexts.has(key)) {
				issues.push({
					file,
					key,
					message: `missing (exists in ${referenceName})`,
				});
			} else if (!samePlaceholders(actualTexts.get(key), text)) {
				issues.push({
					file,
					key,
					message: `variables and tags differ from ${referenceName}: ${describePlaceholders(actualTexts.get(key))} instead of ${describePlaceholders(text)}`,
				});
			}
		}
		for (const key of actualTexts.keys()) {
			if (!expectedTexts.has(key)) {
				issues.push({
					file,
					key,
					message: `not in ${referenceName}: remove it, or add it there`,
				});
			}
		}
	}
	return issues;
};

// A variant (fr/inclusive/) is an overlay: it holds only keys of its locale,
// with the same variables and tags.
export const checkVariant = (locale, variantName) => {
	const issues = [];
	const directory = path.join(locale.directory, variantName);
	for (const [namespace, overlay] of Object.entries(
		locale.variants[variantName],
	)) {
		const file = fileOf(directory, namespace);
		const base = locale.namespaces[namespace];
		if (base === undefined) {
			issues.push({
				file,
				key: "",
				message: `no ${fileOf(locale.directory, namespace)} to overlay`,
			});
			continue;
		}
		const baseTexts = flatten(base);
		for (const [key, text] of flatten(overlay)) {
			if (!baseTexts.has(key)) {
				issues.push({
					file,
					key,
					message: "not in the base catalog: an overlay only replaces texts",
				});
			} else if (!samePlaceholders(text, baseTexts.get(key))) {
				issues.push({
					file,
					key,
					message: `variables and tags differ from the base: ${describePlaceholders(text)} instead of ${describePlaceholders(baseTexts.get(key))}`,
				});
			}
		}
	}
	return issues;
};

// A namespace file that <locale>/index.ts does not import is never loaded.
export const checkIndex = (directory, namespaces, indexSource) =>
	Object.keys(namespaces)
		.filter((namespace) => !indexSource.includes(`./${namespace}.json`))
		.map((namespace) => ({
			file: fileOf(directory, namespace),
			key: "",
			message: "not imported in index.ts: its texts are never loaded",
		}));

// Comments are blanked (line breaks kept, so line numbers stay true). A "//"
// counts as a comment at the start of a line or after a space, which leaves
// "https://…" alone.
const stripComments = (source) =>
	source
		.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " "))
		.replace(/(^|\s)\/\/.*$/gm, "$1");

const lineOf = (source, index) => source.slice(0, index).split("\n").length;

const BINDING =
	/\b(?:const|let|var)\s+(\w+)\s*=\s*(?:await\s+)?(?:useTranslations|getTranslations)\(\s*([^)]*?)\s*\)/g;
const LITERAL = /^(["'`])([\w.]*)\1$/;

// The first argument of a call, starting at `start` (just after the "(").
// → { literal } for "key", { pattern } for `section.${name}` ("section.*"),
// { dynamic: true } for anything else (a variable, an expression).
const readKeyArgument = (source, start) => {
	const quote = source[start];
	if (quote !== '"' && quote !== "'" && quote !== "`") {
		return { dynamic: true };
	}
	let end = start + 1;
	let depth = 0;
	while (end < source.length) {
		const char = source[end];
		if (quote === "`" && char === "$" && source[end + 1] === "{") {
			depth += 1;
			end += 1;
		} else if (depth > 0) {
			if (char === "{") depth += 1;
			if (char === "}") depth -= 1;
		} else if (char === quote) {
			break;
		}
		end += 1;
	}
	// A key followed by anything but "," or ")" is part of an expression
	// ("section." + name): it cannot be followed.
	if (!/^\s*[,)]/.test(source.slice(end + 1))) {
		return { dynamic: true };
	}
	const text = source.slice(start + 1, end);
	if (!text.includes("${")) {
		return { literal: text };
	}
	let pattern = "";
	depth = 0;
	for (let index = 0; index < text.length; index += 1) {
		if (text[index] === "$" && text[index + 1] === "{") {
			if (depth === 0) pattern += "*";
			depth += 1;
			index += 1;
		} else if (depth > 0) {
			if (text[index] === "{") depth += 1;
			if (text[index] === "}") depth -= 1;
		} else {
			pattern += text[index];
		}
	}
	return { pattern };
};

const join = (namespace, key) => (namespace ? `${namespace}.${key}` : key);

// What a source file reads from the catalogs. It follows the translators of
// next-intl: `const t = useTranslations("namespace")` (or getTranslations),
// then t("key"), t.rich("key"), t.markup, t.raw, t.has.
// → {
//   keys:     [{ key, line }]        t("key"): one full key
//   patterns: [{ pattern, line }]    t(`section.${name}`): "namespace.section.*"
//   dynamic:  [{ namespace, line }]  t(variable): some key of the namespace
//   unknown:  [{ line }]             useTranslations(variable): cannot be followed
//   literals: Set of the strings of the file that look like a key
// }
export const extractUsage = (rawSource) => {
	const source = stripComments(rawSource);
	const usage = {
		keys: [],
		patterns: [],
		dynamic: [],
		unknown: [],
		literals: new Set(),
	};

	for (const match of source.matchAll(/(["'`])([\w.]+)\1/g)) {
		usage.literals.add(match[2]);
	}

	const bindings = [];
	for (const match of source.matchAll(BINDING)) {
		const argument = match[2];
		const literal = argument.match(LITERAL);
		if (argument !== "" && !literal) {
			usage.unknown.push({ line: lineOf(source, match.index) });
			continue;
		}
		bindings.push({
			name: match[1],
			namespace: literal ? literal[2] : "",
			index: match.index,
			end: match.index + match[0].length,
		});
	}

	for (const name of new Set(bindings.map((binding) => binding.name))) {
		// The translator of a use is the last one declared before it.
		const bindingAt = (index) =>
			bindings.findLast(
				(binding) => binding.name === name && binding.end <= index,
			);

		const calls = new RegExp(
			`(?<![\\w.$])${name}(?:\\.(?:rich|markup|raw|has))?\\(\\s*`,
			"g",
		);
		for (const match of source.matchAll(calls)) {
			const binding = bindingAt(match.index);
			if (!binding) {
				continue;
			}
			const line = lineOf(source, match.index);
			const argument = readKeyArgument(source, match.index + match[0].length);
			if (argument.literal !== undefined) {
				usage.keys.push({
					key: join(binding.namespace, argument.literal),
					line,
				});
			} else if (argument.pattern !== undefined) {
				usage.patterns.push({
					pattern: join(binding.namespace, argument.pattern),
					line,
				});
			} else {
				usage.dynamic.push({ namespace: binding.namespace, line });
			}
		}

		// A translator given to something else (a prop, an argument) is read
		// out of sight: its namespace is treated like a dynamic key.
		const passed = new RegExp(`(?<![\\w.$])${name}(?![\\w$]|\\s*[(.=:])`, "g");
		for (const match of source.matchAll(passed)) {
			const binding = bindingAt(match.index);
			if (binding) {
				usage.dynamic.push({
					namespace: binding.namespace,
					line: lineOf(source, match.index),
				});
			}
		}
	}

	return usage;
};

// "lists.categories.*" → a test of full keys. "*" is one or more segments.
export const patternToRegExp = (pattern) =>
	new RegExp(
		`^${pattern
			.split("*")
			.map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
			.join(".+")}$`,
	);

// Compares the keys of the reference catalog with what the source reads.
// - keys: the full keys ("namespace.section.key") of the reference catalog
// - usages: [{ file, usage }] from extractUsage
// - usedElsewhere: [{ pattern, reason }], keys read in a way the check cannot
//   see (the allowlist of the config)
// - catalogFile: (key) → the file of a key, for the report
export const checkUsage = ({
	keys,
	usages,
	usedElsewhere = [],
	catalogFile,
}) => {
	const issues = [];
	const used = new Set();
	const literals = new Set();
	const dynamicNamespaces = new Set();

	for (const { file, usage } of usages) {
		for (const literal of usage.literals) {
			literals.add(literal);
		}
		for (const { line } of usage.unknown) {
			issues.push({
				file: `${file}:${line}`,
				key: "",
				message:
					"the namespace of useTranslations is not a plain string: the check cannot follow it",
			});
		}
		for (const { key, line } of usage.keys) {
			if (keys.has(key)) {
				used.add(key);
			} else {
				issues.push({
					file: `${file}:${line}`,
					key,
					message: "used in the code, missing from the catalog",
				});
			}
		}
		for (const { pattern, line } of usage.patterns) {
			const test = patternToRegExp(pattern);
			const matches = [...keys].filter((key) => test.test(key));
			if (matches.length === 0) {
				issues.push({
					file: `${file}:${line}`,
					key: pattern,
					message: "used in the code, no key of the catalog matches",
				});
			}
			for (const key of matches) {
				used.add(key);
			}
		}
		for (const { namespace } of usage.dynamic) {
			dynamicNamespaces.add(namespace);
		}
	}

	// t(variable): the key is a value somewhere in the code. A key of that
	// namespace counts as used when the code holds it as a string ("notFound"
	// for errors.notFound).
	for (const namespace of dynamicNamespaces) {
		const prefix = namespace ? `${namespace}.` : "";
		for (const key of keys) {
			if (key.startsWith(prefix) && literals.has(key.slice(prefix.length))) {
				used.add(key);
			}
		}
	}

	const unused = new Set([...keys].filter((key) => !used.has(key)));
	for (const { pattern } of usedElsewhere) {
		const test = patternToRegExp(pattern);
		const matches = [...unused].filter((key) => test.test(key));
		if (matches.length === 0) {
			issues.push({
				file: "scripts/i18n-check.config.mjs",
				key: pattern,
				message:
					"usedElsewhere entry that excuses no key: remove it from the list",
			});
		}
		for (const key of matches) {
			unused.delete(key);
		}
	}
	for (const key of [...unused].sort()) {
		issues.push({
			file: catalogFile(key),
			key,
			message: "not used in the code: remove it from every locale",
		});
	}

	return issues;
};

const listSourceFiles = (directory, root, ignored) => {
	const files = [];
	for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
		const file = path.join(directory, entry.name);
		const relative = path.relative(root, file).split(path.sep).join("/");
		if (
			ignored.some(
				(prefix) => relative === prefix || relative.startsWith(`${prefix}/`),
			)
		) {
			continue;
		}
		if (entry.isDirectory()) {
			files.push(...listSourceFiles(file, root, ignored));
		} else if (SOURCE_FILE.test(entry.name) && !entry.name.endsWith(".d.ts")) {
			files.push(file);
		}
	}
	return files.sort();
};

// Runs every check. Paths of the config are relative to `root`.
// → { issues, summary }
export const runChecks = ({
	root,
	messagesDir,
	referenceLocale,
	ignoredSources = [],
	usedElsewhere = [],
}) => {
	const issues = [];
	const absoluteMessagesDir = path.join(root, messagesDir);
	const catalogs = readCatalogs(absoluteMessagesDir, issues, root);
	const reference = catalogs[referenceLocale];
	if (!reference) {
		issues.push({
			file: path.join(messagesDir, referenceLocale),
			key: "",
			message: "the folder of the reference locale is missing",
		});
		return { issues, summary: "" };
	}

	for (const [name, locale] of Object.entries(catalogs)) {
		issues.push(...checkValues(locale.directory, locale.namespaces));
		const index = path.join(root, locale.directory, "index.ts");
		if (fs.existsSync(index)) {
			issues.push(
				...checkIndex(
					locale.directory,
					locale.namespaces,
					fs.readFileSync(index, "utf8"),
				),
			);
		}
		if (name !== referenceLocale) {
			issues.push(...compareLocales(reference, locale, referenceLocale));
		}
		for (const variant of Object.keys(locale.variants)) {
			issues.push(
				...checkValues(
					path.join(locale.directory, variant),
					locale.variants[variant],
				),
				...checkVariant(locale, variant),
			);
		}
	}

	const keys = new Set();
	for (const [namespace, catalog] of Object.entries(reference.namespaces)) {
		if (isObject(catalog)) {
			for (const key of flatten(catalog).keys()) {
				keys.add(`${namespace}.${key}`);
			}
		}
	}

	const sources = listSourceFiles(root, root, [
		"node_modules",
		messagesDir,
		...ignoredSources,
	]);
	const usages = sources.map((file) => ({
		file: path.relative(root, file),
		usage: extractUsage(fs.readFileSync(file, "utf8")),
	}));
	issues.push(
		...checkUsage({
			keys,
			usages,
			usedElsewhere,
			catalogFile: (key) =>
				fileOf(reference.directory, key.slice(0, key.indexOf("."))),
		}),
	);

	const locales = Object.keys(catalogs);
	return {
		issues,
		summary: `${keys.size} keys, ${locales.length} locales (${locales.join(", ")}), ${sources.length} source files`,
	};
};

export const formatIssue = ({ file, key, message }) =>
	[file, key, message].filter(Boolean).join("  ");
