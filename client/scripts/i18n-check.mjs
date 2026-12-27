#!/usr/bin/env node
// Checks the catalogs of i18n/messages/ against each other and against the
// code. Run it with `npm run i18n:check`; docs/i18n.md says what it checks.

import path from "node:path";
import { formatIssue, runChecks } from "./i18n-check-lib.mjs";
import config from "./i18n-check.config.mjs";

const root = path.join(import.meta.dirname, "..");
const { issues, summary } = runChecks({ root, ...config });

if (issues.length > 0) {
	for (const issue of issues) {
		console.error(formatIssue(issue));
	}
	console.error(`\ni18n check: ${issues.length} problem(s). ${summary}`);
	process.exit(1);
}

console.log(`i18n check: OK. ${summary}`);
