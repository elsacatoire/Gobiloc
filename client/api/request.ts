import { apiErrorKey } from "@/api/apiError";
import { AppError, type ErrorKey } from "@/i18n/errors";

// The data of an answer, or an AppError with the key of the code the API sent, else
// the fallback key.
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
