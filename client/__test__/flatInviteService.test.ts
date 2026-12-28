import { acceptFlatInvite } from "@/api/services/flatInviteService";
import apiClient from "@/utils/api";
import { AxiosError } from "axios";
import { apiError } from "./helpers/apiError";

jest.mock("@/utils/api", () => ({
	__esModule: true,
	default: { post: jest.fn() },
	apiFlatClient: { post: jest.fn() },
}));

const post = apiClient.post as jest.Mock;

describe("acceptFlatInvite", () => {
	const code = { invitation_code: "abc" };

	it.each([
		["invitation_invalid", "invitationInvalid"],
		["invitation_expired", "invitationExpired"],
		["already_in_flat", "alreadyInFlat"],
	])("explains a refusal with the code %s", async (reason, key) => {
		post.mockRejectedValue(apiError(400, "validation_error", [reason]));

		await expect(acceptFlatInvite(code)).rejects.toMatchObject({ key });
	});

	it("joins the flat of the code", async () => {
		post.mockResolvedValue({ data: { message: "Invitation accepted" } });

		await expect(acceptFlatInvite(code)).resolves.toBeUndefined();
		expect(post).toHaveBeenCalledWith("/accept-invite/", code);
	});

	it("has a general message when the API gives no code", async () => {
		post.mockRejectedValue(new AxiosError("Network Error"));

		await expect(acceptFlatInvite(code)).rejects.toMatchObject({
			key: "inviteCodeFailed",
		});
	});
});
