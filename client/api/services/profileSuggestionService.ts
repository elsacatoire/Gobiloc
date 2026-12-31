import { request } from "@/api/request";
import type { ProfileSuggestion } from "@/types/profileSuggestion";
import apiClient from "@/utils/api";

// The API keeps it without its author.
export const sendProfileSuggestion = async (
	suggestion: ProfileSuggestion,
): Promise<void> => {
	await request(
		apiClient.post("/profile-suggestion/", suggestion),
		"suggestionSendFailed",
	);
};
