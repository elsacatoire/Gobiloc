import { login, logout } from "@/api/services/authService";
import apiClient, { apiPublicClient } from "@/utils/api";
import { AxiosError } from "axios";
import { apiError, otherError } from "./helpers/apiError";

jest.mock("@/utils/api", () => ({
	__esModule: true,
	default: { post: jest.fn() },
	apiPublicClient: { post: jest.fn() },
}));

const publicPost = apiPublicClient.post as jest.Mock;
const post = apiClient.post as jest.Mock;

describe("login", () => {
	it("returns the tokens of the account", async () => {
		const tokens = { access: "access-1", refresh: "refresh-1" };
		publicPost.mockResolvedValue({ data: tokens });

		await expect(login("jane@example.org", "Passw0rd!")).resolves.toEqual(
			tokens,
		);
		// Without the session client: a refused login is not an expired session.
		expect(publicPost).toHaveBeenCalledWith("/token/", {
			email: "jane@example.org",
			password: "Passw0rd!",
		});
	});

	it.each([
		[apiError(401, "no_active_account"), "loginInvalid"],
		[apiError(429, "throttled"), "tooManyAttempts"],
		[apiError(500, "server_error"), "serverError"],
		[otherError(401, {}), "loginInvalid"],
		[new AxiosError("Network Error"), "loginServerUnreachable"],
		[otherError(502), "loginServerUnreachable"],
	])("throws the key of a refused login (%#)", async (error, key) => {
		publicPost.mockRejectedValue(error);

		await expect(login("jane@example.org", "wrong")).rejects.toMatchObject({
			key,
		});
	});
});

describe("logout", () => {
	it("sends the refresh token to revoke", async () => {
		post.mockResolvedValue({ data: {} });

		await logout("refresh-1");

		expect(post).toHaveBeenCalledWith("/token/logout/", {
			refresh: "refresh-1",
		});
	});

	it("throws a key when the token cannot be revoked", async () => {
		post.mockRejectedValue(new AxiosError("Network Error"));

		await expect(logout("refresh-1")).rejects.toMatchObject({
			key: "unknown",
		});
	});
});
