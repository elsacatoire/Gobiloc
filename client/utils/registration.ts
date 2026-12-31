import { apiErrorKey, isApiErrorBody, statusErrorKey } from "@/api/apiError";
import type { Locale, WritingStyle } from "@/i18n/config";
import type { ErrorKey } from "@/i18n/errors";
import { type ProfileItems, emptyProfileItems } from "@/types/user";
import { isAxiosError } from "axios";

// The server has the last word: it also refuses common passwords.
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

export type RegistrationOptions = Partial<ProfileItems> & {
	language?: Locale;
	writing_style?: WritingStyle;
};

// Only what the user gave or changed. A null language or style: the browser keeps deciding.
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

// The account can then be created without them.
export const onlyOptionsRefused = (
	error: unknown,
	options: RegistrationOptions,
): boolean => {
	if (!isAxiosError(error) || error.response?.status !== 400) {
		return false;
	}
	const body: unknown = error.response.data;
	if (!isApiErrorBody(body) || body.errors.length === 0) {
		return false;
	}
	const sent = Object.keys(options);
	return body.errors.every(
		({ field }) =>
			field !== null &&
			// "allergens.1" names an item of the list `allergens`.
			sent.includes(field.split(".")[0]),
	);
};
