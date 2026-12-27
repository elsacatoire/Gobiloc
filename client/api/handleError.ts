import { apiErrorKey, statusErrorKey } from "@/api/apiError";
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
		// The code sent by the API, else the message of the status: a code this
		// client does not know yet must not break it.
		return (
			apiErrorKey(error) ?? statusErrorKey(error.response.status) ?? "unknown"
		);
	}

	return "unknown";
};
