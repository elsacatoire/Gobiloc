import { apiErrorKey, statusErrorKey } from "@/api/apiError";
import type { ErrorKey } from "@/i18n/errors";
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
