import { updateProfile } from "@/api/services/userService";
import apiClient from "@/utils/api";
import { AxiosError, type AxiosResponse } from "axios";

jest.mock("@/utils/api", () => ({
	__esModule: true,
	default: { patch: jest.fn() },
}));

const refuse = (field: string) =>
	(apiClient.patch as jest.Mock).mockRejectedValue(
		new AxiosError("refused", "ERR_BAD_REQUEST", undefined, undefined, {
			status: 400,
			data: {
				code: "validation_error",
				detail: "Invalid input.",
				errors: [{ field, code: "invalid", detail: "" }],
			},
		} as AxiosResponse),
	);

describe("updateProfile", () => {
	const profile = { username: "jane", avatar: "avatar3" };

	it("says when the API refuses the username", async () => {
		refuse("username");

		await expect(updateProfile(1, profile)).rejects.toMatchObject({
			key: "profileUsernameTaken",
		});
	});

	it("has a general message for any other refusal", async () => {
		refuse("avatar");

		await expect(updateProfile(1, profile)).rejects.toMatchObject({
			key: "profileSaveFailed",
		});
	});
});
