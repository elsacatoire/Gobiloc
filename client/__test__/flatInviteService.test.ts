import {
	acceptFlatInvite,
	createFlatInvite,
} from "@/api/services/flatInviteService";
import apiClient, { apiFlatClient } from "@/utils/api";
import { AxiosError } from "axios";
import { apiError } from "./helpers/apiError";

jest.mock("@/utils/api", () => ({
	__esModule: true,
	default: { post: jest.fn() },
	apiFlatClient: { post: jest.fn() },
}));

const post = apiClient.post as jest.Mock;
const flatPost = apiFlatClient.post as jest.Mock;

beforeEach(() => jest.clearAllMocks());

describe("createFlatInvite", () => {
	it("asks for a code of the flat of the session", async () => {
		flatPost.mockResolvedValue({ data: { code: "abc" } });

		await expect(createFlatInvite()).resolves.toEqual({ code: "abc" });
		expect(flatPost).toHaveBeenCalledWith("/create-invite/");
		expect(post).not.toHaveBeenCalled();
	});

	it("asks for a code of a flat the session does not know yet", async () => {
		post.mockResolvedValue({ data: { code: "abc" } });

		await expect(createFlatInvite(7)).resolves.toEqual({ code: "abc" });
		expect(post).toHaveBeenCalledWith("/flat/7/create-invite/");
		expect(flatPost).not.toHaveBeenCalled();
	});

	it("shows the reason the API gives, else its own message", async () => {
		post.mockRejectedValueOnce(apiError(403, "not_flat_member"));
		await expect(createFlatInvite(7)).rejects.toMatchObject({
			key: "forbidden",
		});

		post.mockRejectedValueOnce(new Error("Network Error"));
		await expect(createFlatInvite(7)).rejects.toMatchObject({
			key: "inviteFailed",
		});
	});
});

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
