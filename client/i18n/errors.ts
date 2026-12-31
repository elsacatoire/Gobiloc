import type { Messages } from "./messages";

export type ErrorKey = keyof Messages["errors"];

// Code outside a component cannot translate: it throws a key, which the component shows.
export class AppError extends Error {
	readonly key: ErrorKey;

	constructor(key: ErrorKey) {
		super(key);
		this.name = "AppError";
		this.key = key;
	}
}
