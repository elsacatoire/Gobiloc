/**
 * @jest-environment node
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
	checkColours,
	formatIssue,
	runChecks,
} from "../scripts/colours-check-lib.mjs";

const found = (source: string) =>
	checkColours(source).map((issue: { found: string }) => issue.found);

describe("checkColours", () => {
	it.each([
		['<p className="text-teal-700">', "text-teal-700"],
		['<p className="p-3 hover:bg-white">', "bg-white"],
		['<p className="border-t-slate-300">', "border-t-slate-300"],
		['<p className="bg-black/80">', "bg-black"],
		['<p className="ring-offset-gray-50">', "ring-offset-gray-50"],
		['<p className="text-[#0f766e]">', "text-[#0f766e]"],
		['<Pencil color="teal" />', 'color="teal"'],
		["<Pencil color={ink} />", "color={ink}"],
		['<p className="p-3 dark:bg-card">', "dark:bg-card"],
	])("finds the colour of %s", (source, expected) => {
		expect(found(source)).toEqual([expected]);
	});

	it.each([
		'<p className="text-primary bg-secondary/20 border-input">',
		'<p className="text-sm from-brand-soft to-brand">',
		'<p className="border-transparent text-current">',
		'<p className="max-w-[350px] grid-cols-[1fr_auto]">',
		"const whiteList = [100];",
		'const theme = { dark: "Sombre" };',
	])("accepts %s", (source) => {
		expect(found(source)).toEqual([]);
	});

	it("gives the line of each colour", () => {
		expect(
			checkColours("one\nbg-red-500 text-white\n").map(
				(issue: { line: number }) => issue.line,
			),
		).toEqual([2, 2]);
	});
});

describe("runChecks", () => {
	it("reads the folders of the app but the ignored ones", () => {
		const root = fs.mkdtempSync(path.join(os.tmpdir(), "colours-"));
		fs.mkdirSync(path.join(root, "app/ui"), { recursive: true });
		fs.mkdirSync(path.join(root, "app/list"));
		fs.writeFileSync(path.join(root, "app/ui/dialog.tsx"), "bg-black/80");
		fs.writeFileSync(path.join(root, "app/list/page.tsx"), "\nbg-teal-50");

		const { issues, summary } = runChecks({
			root,
			directory: "app",
			ignored: [path.join("app", "ui")],
		});
		fs.rmSync(root, { recursive: true });

		expect(issues.map(formatIssue)).toEqual([
			`${path.join("app", "list", "page.tsx")}:2  bg-teal-50  a colour of the palette: use a token (docs/theme.md)`,
		]);
		expect(summary).toBe("1 source files");
	});
});
