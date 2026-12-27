import { AppError, type ErrorKey } from "@/i18n/errors";
import { isAxiosError } from "axios";

// Turns anything thrown by an API call into the key of a message for the
// user. The component shows it with useTranslations("errors").
export const handleError = (error: unknown): ErrorKey => {
	// The services throw errors that already carry their key.
	if (error instanceof AppError) {
		return error.key;
	}

	if (isAxiosError(error)) {
		if (!error.response) {
			return "serverUnreachable";
		}
		if (error.response.status === 403) {
			return "forbidden";
		}
		if (error.response.status === 404) {
			return "notFound";
		}
		if (error.response.status === 429) {
			return "tooManyAttempts";
		}
	}

	return "unknown";
};
