import { apiErrorKey, statusErrorKey } from "@/api/apiError";
import { AppError, type ErrorKey } from "@/i18n/errors";
import { isAxiosError } from "axios";

// The key of a message for anything a call can throw.
export const handleError = (error: unknown): ErrorKey => {
	if (error instanceof AppError) {
		return error.key;
	}

	if (isAxiosError(error)) {
		if (!error.response) {
			return "serverUnreachable";
		}
		// A code this client does not know yet must not break it.
		return (
			apiErrorKey(error) ?? statusErrorKey(error.response.status) ?? "unknown"
		);
	}

	return "unknown";
};
