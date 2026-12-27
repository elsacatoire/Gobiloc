import {
	savePreferences,
	saveProfileDetails,
	updateProfile,
} from "@/api/services/userService";
import apiClient from "@/utils/api";
import { AxiosError } from "axios";
import { apiError } from "./helpers/apiError";

jest.mock("@/utils/api", () => ({
	__esModule: true,
	default: { patch: jest.fn() },
}));

const patch = apiClient.patch as jest.Mock;

describe("updateProfile", () => {
	const profile = { username: "jane", avatar: "avatar3" };

	it("says when the username is taken", async () => {
		patch.mockRejectedValue(
			apiError(400, "validation_error", ["username_taken"], "username"),
		);

		await expect(updateProfile(1, profile)).rejects.toMatchObject({
			key: "usernameTaken",
		});
	});

	it("does not guess from the name of the refused field", async () => {
		patch.mockRejectedValue(
			apiError(400, "validation_error", ["max_length"], "username"),
		);

		await expect(updateProfile(1, profile)).rejects.toMatchObject({
			key: "invalidInput",
		});
	});

	it("has a general message when the API gives no code", async () => {
		patch.mockRejectedValue(new AxiosError("Network Error"));

		await expect(updateProfile(1, profile)).rejects.toMatchObject({
			key: "profileSaveFailed",
		});
	});
});

describe("savePreferences", () => {
	it("sends the choice to the account of the user", async () => {
		patch.mockResolvedValue({ data: {} });

		await savePreferences(4, { language: "en" });

		expect(patch).toHaveBeenCalledWith("/user/4/", { language: "en" });
	});

	it("says the choice was not saved when the call fails", async () => {
		patch.mockRejectedValue(apiError(500, "server_error"));

		await expect(
			savePreferences(4, { writing_style: "inclusive" }),
		).rejects.toMatchObject({ key: "preferencesSaveFailed" });
	});
});

describe("saveProfileDetails", () => {
	it("sends only what changes and returns the profile", async () => {
		patch.mockResolvedValue({ data: { username: "jane", gender: null } });

		const profile = await saveProfileDetails(4, { gender: null });

		expect(patch).toHaveBeenCalledWith("/user/4/", { gender: null });
		expect(profile).toEqual({ username: "jane", gender: null });
	});

	it("takes the message from the code of the API", async () => {
		patch.mockRejectedValue(
			apiError(400, "validation_error", ["max_length"], "gender"),
		);

		await expect(
			saveProfileDetails(4, { gender: "x".repeat(51) }),
		).rejects.toMatchObject({ key: "invalidInput" });
	});

	it("has a general message when the API gives no code", async () => {
		patch.mockRejectedValue(new AxiosError("Network Error"));

		await expect(
			saveProfileDetails(4, { status: "away" }),
		).rejects.toMatchObject({ key: "profileSaveFailed" });
	});
});
