import { request } from "@/api/request";
import type { ProfileSuggestion } from "@/types/ProfileSuggestionType";
import apiClient from "@/utils/api";

// Sends a suggestion for a list of the profile to the maintainers. The API
// keeps it without its author and never gives it back.
export const sendProfileSuggestion = async (
	suggestion: ProfileSuggestion,
): Promise<void> => {
	await request(
		apiClient.post("/profile-suggestion/", suggestion),
		"suggestionSendFailed",
	);
};
