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

// The key of the message for a refused registration, from the answer of the server.
export const registrationError = (error: unknown): ErrorKey => {
	if (!isAxiosError(error) || !error.response) {
		return "serverUnreachable";
	}
	const { status, data } = error.response;
	if (status === 429) {
		return "tooManyAttempts";
	}
	if (status === 409 && data?.email) {
		return "emailTaken";
	}
	if (status === 409 && data?.username) {
		return "usernameTaken";
	}
	if (data?.password) {
		return "passwordRefused";
	}
	if (data?.email) {
		return "emailRefused";
	}
	if (data?.username) {
		return "usernameRefused";
	}
	return "registrationFailed";
};
