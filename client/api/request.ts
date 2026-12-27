import { apiErrorKey } from "@/api/apiError";
import { AppError, type ErrorKey } from "@/i18n/errors";

// Waits for a call to the API and returns the data of its answer. A failed
// call throws an AppError with the key of the code the API sent, else with
// the fallback key of the service. Every service goes through here, so the
// rule is written once.
export const request = async <T>(
	call: Promise<{ data: T }>,
	fallbackKey: ErrorKey,
): Promise<T> => {
	try {
		const response = await call;
		return response.data;
	} catch (error) {
		throw new AppError(apiErrorKey(error) ?? fallbackKey);
	}
};
