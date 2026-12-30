import type { ErrorKey } from "@/i18n/errors";
import { isAxiosError } from "axios";

// The body of an error answer of the API (docs/api.md, "Errors").
export type ApiErrorBody = {
	code: string;
	detail: string;
	errors: { field: string | null; code: string; detail: string }[];
};

// API code → key of the "errors" namespace. The API sends codes, never texts
// to show: this table is where a code gets its text, in every language and
// writing style. Every code of the API has an entry (a test checks it); a
// code that is not here is shown with the message of the HTTP status.
export const apiErrorKeys = {
	// Kinds of error (the top-level code).
	validation_error: "invalidInput",
	parse_error: "unknown",
	not_authenticated: "sessionExpired",
	authentication_failed: "sessionExpired",
	token_not_valid: "sessionExpired",
	no_active_account: "loginInvalid",
	permission_denied: "forbidden",
	not_flat_member: "forbidden",
	not_found: "notFound",
	flat_not_found: "notFound",
	method_not_allowed: "unknown",
	not_acceptable: "unknown",
	unsupported_media_type: "unknown",
	throttled: "tooManyAttempts",
	suggestion_limit_reached: "suggestionLimitReached",
	server_error: "serverError",
	// Reasons of a validation error (errors[].code).
	required: "fieldRequired",
	blank: "fieldRequired",
	null: "fieldRequired",
	invalid: "invalidInput",
	max_length: "invalidInput",
	min_length: "invalidInput",
	max_value: "invalidInput",
	min_value: "invalidInput",
	invalid_choice: "invalidInput",
	does_not_exist: "invalidInput",
	unique: "invalidInput",
	empty_body: "invalidInput",
	email_taken: "emailTaken",
	username_taken: "usernameTaken",
	password_too_short: "passwordTooShort",
	password_too_common: "passwordTooCommon",
	password_entirely_numeric: "passwordNumeric",
	password_too_similar: "passwordTooSimilar",
	password_change_not_allowed: "invalidInput",
	current_password_wrong: "currentPasswordWrong",
	already_in_flat: "alreadyInFlat",
	invitation_invalid: "invitationInvalid",
	invitation_expired: "invitationExpired",
	payer_not_in_flat: "payerNotInFlat",
	currency_not_changeable: "currencyNotChangeable",
	main_budget_not_deletable: "mainBudgetNotDeletable",
	budget_has_expenses: "budgetHasExpenses",
	url_not_https: "urlNotHttps",
} as const satisfies Record<string, ErrorKey>;

export const isApiErrorBody = (data: unknown): data is ApiErrorBody =>
	typeof data === "object" &&
	data !== null &&
	typeof (data as ApiErrorBody).code === "string" &&
	Array.isArray((data as ApiErrorBody).errors);

const keyOf = (code: unknown): ErrorKey | undefined =>
	typeof code === "string" && Object.hasOwn(apiErrorKeys, code)
		? apiErrorKeys[code as keyof typeof apiErrorKeys]
		: undefined;

// The key of the message for an error answer of the API: the first reason it
// gives (errors[].code) that has a text, else its kind (code). Null when the
// error is not an answer of the API, or when none of its codes is known here.
export const apiErrorKey = (error: unknown): ErrorKey | null => {
	if (!isAxiosError(error) || !isApiErrorBody(error.response?.data)) {
		return null;
	}
	const { code, errors } = error.response.data;
	for (const reason of errors) {
		const key = keyOf(reason?.code);
		if (key) {
			return key;
		}
	}
	return keyOf(code) ?? null;
};

// The key of the message of an HTTP status, for an answer with no known code.
export const statusErrorKey = (status: number): ErrorKey | null => {
	if (status === 403) {
		return "forbidden";
	}
	if (status === 404) {
		return "notFound";
	}
	if (status === 429) {
		return "tooManyAttempts";
	}
	return null;
};
