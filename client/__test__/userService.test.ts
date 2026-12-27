import { updateProfile } from "@/api/services/userService";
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
