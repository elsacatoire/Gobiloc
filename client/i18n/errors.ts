import type { Messages } from "./messages";

// The key of an error message, in the "errors" namespace.
export type ErrorKey = keyof Messages["errors"];

// An error whose message is a key to translate, not a text. Code that runs
// outside a component (services, helpers) cannot translate: it throws or
// returns a key, and the component shows it with useTranslations("errors").
export class AppError extends Error {
	readonly key: ErrorKey;

	constructor(key: ErrorKey) {
		super(key);
		this.name = "AppError";
		this.key = key;
	}
}
