// Settings of `npm run i18n:check` (docs/i18n.md, "Checks"). Paths are
// relative to client/.
const config = {
	messagesDir: "i18n/messages",

	// The locale whose keys are the keys every other locale must have. Same
	// as defaultLocale in i18n/config.ts.
	referenceLocale: "fr",

	// Folders and files where the check does not look for keys: generated
	// code, tests (they assert texts, not keys) and the check itself.
	ignoredSources: [
		".next",
		"coverage",
		"__test__",
		"scripts",
		"app/components/ui",
	],

	// Keys the code reads in a way the check cannot see. The check follows
	// t("key"), t(`section.${name}`) and, for t(variable), the strings of the
	// code that are a key of that namespace. A key read any other way (built
	// from a value of the API, for example) is listed here, with the reason:
	//   { pattern: "errors.api.*", reason: "built from the error code of the API" }
	// "*" stands for one or more segments. An entry that excuses no key is
	// itself an error, so the list cannot rot.
	usedElsewhere: [],
};

export default config;
