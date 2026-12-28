import { apiErrorKey } from "@/api/apiError";
import { AppError } from "@/i18n/errors";
import type { ProfileSuggestion } from "@/types/ProfileSuggestionType";
import apiClient from "@/utils/api";

// Sends a suggestion for a list of the profile to the maintainers. The API
// keeps it without its author and never gives it back.
export const sendProfileSuggestion = async (
	suggestion: ProfileSuggestion,
): Promise<void> => {
	try {
		await apiClient.post("/profile-suggestion/", suggestion);
	} catch (error) {
		throw new AppError(apiErrorKey(error) ?? "suggestionSendFailed");
	}
};
