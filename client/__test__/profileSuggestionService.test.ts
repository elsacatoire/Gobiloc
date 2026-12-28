import { sendProfileSuggestion } from "@/api/services/profileSuggestionService";
import apiClient from "@/utils/api";
import { AxiosError } from "axios";
import { apiError } from "./helpers/apiError";

jest.mock("@/utils/api", () => ({
	__esModule: true,
	default: { post: jest.fn() },
}));

const post = apiClient.post as jest.Mock;

describe("sendProfileSuggestion", () => {
	const suggestion = { kind: "diet", text: "Halal", language: "fr" } as const;

	it("sends the suggestion to the API", async () => {
		post.mockResolvedValue({ data: suggestion });

		await sendProfileSuggestion(suggestion);

		expect(post).toHaveBeenCalledWith("/profile-suggestion/", suggestion);
	});

	it("says when the user has sent too many suggestions", async () => {
		post.mockRejectedValue(apiError(429, "suggestion_limit_reached"));

		await expect(sendProfileSuggestion(suggestion)).rejects.toMatchObject({
			key: "suggestionLimitReached",
		});
	});

	it("says when the API refuses the text", async () => {
		post.mockRejectedValue(
			apiError(400, "validation_error", ["max_length"], "text"),
		);

		await expect(sendProfileSuggestion(suggestion)).rejects.toMatchObject({
			key: "invalidInput",
		});
	});

	it("has a general message when the API gives no code", async () => {
		post.mockRejectedValue(new AxiosError("Network Error"));

		await expect(sendProfileSuggestion(suggestion)).rejects.toMatchObject({
			key: "suggestionSendFailed",
		});
	});
});
