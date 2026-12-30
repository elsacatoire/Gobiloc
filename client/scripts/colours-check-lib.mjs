// The logic of `npm run colours:check` (see docs/theme.md, "The check"). Plain
// Node, no dependency: it reads the source as text.
//
// An issue is { file, line, found, message }.

import fs from "node:fs";
import path from "node:path";

const SOURCE_FILE = /\.(ts|tsx)$/;

const HUES =
	"slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
// What a Tailwind class can colour.
const PROPERTIES =
	"text|bg|border(?:-[trblxyse])?|ring(?:-offset)?|from|via|to|fill|stroke|divide|outline|decoration|accent|caret|shadow|placeholder";

const RULES = [
	{
		// `bg-teal-700`, `hover:text-white`, `border-t-slate-300`, `bg-black/80`
		pattern: new RegExp(
			`(?<![\\w-])(?:${PROPERTIES})-(?:(?:${HUES})-\\d{2,3}|white|black)(?![\\w-])`,
			"g",
		),
		message: "a colour of the palette: use a token (docs/theme.md)",
	},
	{
		// `text-[#0f766e]`, `bg-[rgb(0,0,0)]`
		pattern: new RegExp(
			`(?<![\\w-])(?:${PROPERTIES})-\\[(?:#|rgb|hsl|oklch)[^\\]]*\\]`,
			"g",
		),
		message: "a colour written by hand: use a token (docs/theme.md)",
	},
	{
		// `<Pencil color="teal" />`
		pattern: /(?<![\w-])color=(?:"[^"]*"|\{[^}]*\})/g,
		message: "a colour in a prop: use a class, `text-primary`",
	},
	{
		// `dark:bg-card`: it would not know the choice of the user.
		pattern: /(?<![\w-])dark:[\w-]+/g,
		message: "a class for the dark theme: give the token a dark value",
	},
];

// The colours of a source file that are not tokens.
export const checkColours = (source) =>
	source.split("\n").flatMap((text, index) =>
		RULES.flatMap(({ pattern, message }) =>
			[...text.matchAll(pattern)].map(([found]) => ({
				line: index + 1,
				found,
				message,
			})),
		),
	);

export const formatIssue = ({ file, line, found, message }) =>
	`${file}:${line}  ${found}  ${message}`;

// Reads every source file of `directory`, but the ones under `ignored`.
export const runChecks = ({ root, directory, ignored }) => {
	const files = fs
		.readdirSync(path.join(root, directory), {
			recursive: true,
			encoding: "utf8",
		})
		.map((name) => path.join(directory, name))
		.filter((file) => SOURCE_FILE.test(file))
		.filter((file) => !ignored.some((folder) => file.startsWith(folder)))
		.sort();
	const issues = files.flatMap((file) =>
		checkColours(fs.readFileSync(path.join(root, file), "utf8")).map(
			(issue) => ({ file, ...issue }),
		),
	);
	return { issues, summary: `${files.length} source files` };
};
