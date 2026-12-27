import { apiErrorKey, statusErrorKey } from "@/api/apiError";
import type { Locale, WritingStyle } from "@/i18n/config";
import type { ErrorKey } from "@/i18n/errors";
import { type ProfileItems, emptyProfileItems } from "@/types/UserType";
import { isAxiosError } from "axios";

// Checks made before the request. The server has the last word: it also
// refuses common passwords and passwords close to the username or email.
export const checkRegistration = (fields: {
	username: string;
	email: string;
	password: string;
	consent: boolean;
}): ErrorKey | null => {
	if (!fields.username.trim()) {
		return "usernameRequired";
	}
	if (!/^\S+@\S+\.\S+$/.test(fields.email.trim())) {
		return "emailInvalid";
	}
	if (fields.password.length < 8) {
		return "passwordTooShort";
	}
	if (/^\d+$/.test(fields.password)) {
		return "passwordNumeric";
	}
	if (!fields.consent) {
		return "consentRequired";
	}
	return null;
};

// The key of the message for a refused registration: the code sent by the
// API, else the message of the status.
export const registrationError = (error: unknown): ErrorKey => {
	if (!isAxiosError(error) || !error.response) {
		return "serverUnreachable";
	}
	return (
		apiErrorKey(error) ??
		statusErrorKey(error.response.status) ??
		"registrationFailed"
	);
};

// What the optional part of the registration form adds to the new account.
export type RegistrationOptions = Partial<ProfileItems> & {
	language?: Locale;
	writing_style?: WritingStyle;
};

// The optional fields to send with a registration: only what the user gave
// or changed. An item left as the API creates it is not sent, and a language
// or a writing style is sent only when the user chose it in the form (null:
// the browser keeps deciding, and the account stays without a choice).
export const registrationOptions = (
	items: ProfileItems,
	language: Locale | null,
	writingStyle: WritingStyle | null,
): RegistrationOptions => {
	const given: ProfileItems = {
		...items,
		gender: items.gender?.trim() || null,
		pronouns: items.pronouns?.trim() || null,
	};
	const options: RegistrationOptions = Object.fromEntries(
		Object.entries(given).filter(([key, value]) => {
			const initial = emptyProfileItems[key as keyof ProfileItems];
			return Array.isArray(value) ? value.length > 0 : value !== initial;
		}),
	);
	if (language) {
		options.language = language;
	}
	if (writingStyle) {
		options.writing_style = writingStyle;
	}
	return options;
};

// True when the API refused a registration because of its optional fields
// only: the account can then be created without them.
export const onlyOptionsRefused = (
	error: unknown,
	options: RegistrationOptions,
): boolean => {
	if (!isAxiosError(error) || error.response?.status !== 400) {
		return false;
	}
	const reasons: unknown = error.response.data?.errors;
	if (!Array.isArray(reasons) || reasons.length === 0) {
		return false;
	}
	const sent = Object.keys(options);
	return reasons.every(
		(reason) =>
			typeof reason?.field === "string" &&
			// "allergens.1" names an item of the list `allergens`.
			sent.includes(reason.field.split(".")[0]),
	);
};
