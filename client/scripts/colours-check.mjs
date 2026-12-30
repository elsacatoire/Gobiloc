#!/usr/bin/env node
// Checks that the app takes its colours from the theme. Run it with
// `npm run colours:check`; docs/theme.md says what it checks.

import path from "node:path";
import { formatIssue, runChecks } from "./colours-check-lib.mjs";

const { issues, summary } = runChecks({
	root: path.join(import.meta.dirname, ".."),
	directory: "app",
	// Written by the shadcn CLI: kept close to what it gives.
	ignored: [path.join("app", "components", "ui")],
});

if (issues.length > 0) {
	for (const issue of issues) {
		console.error(formatIssue(issue));
	}
	console.error(`\ncolours check: ${issues.length} problem(s). ${summary}`);
	process.exit(1);
}

console.log(`colours check: OK. ${summary}`);
