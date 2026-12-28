import {
	createAccount,
	fetchCurrentUser,
	savePreferences,
	updateProfile,
} from "@/api/services/userService";
import apiClient from "@/utils/api";
import { AxiosError } from "axios";
import { aUser } from "./fixtures/user";
import { apiError } from "./helpers/apiError";

jest.mock("@/utils/api", () => ({
	__esModule: true,
	default: { get: jest.fn(), patch: jest.fn(), post: jest.fn() },
}));

const get = apiClient.get as jest.Mock;
const patch = apiClient.patch as jest.Mock;
const post = apiClient.post as jest.Mock;

beforeEach(() => {
	post.mockReset();
});

describe("fetchCurrentUser", () => {
	it("returns the user alone, out of the list the API answers", async () => {
		const jane = aUser();
		get.mockResolvedValue({ data: [jane] });

		await expect(fetchCurrentUser()).resolves.toEqual(jane);
		expect(get).toHaveBeenCalledWith("/user/");
	});

	it("refuses an answer without a user", async () => {
		get.mockResolvedValue({ data: [] });

		await expect(fetchCurrentUser()).rejects.toMatchObject({
			key: "invalidData",
		});
	});

	it("says when the user cannot be read", async () => {
		get.mockRejectedValue(new AxiosError("Network Error"));

		await expect(fetchCurrentUser()).rejects.toMatchObject({
			key: "userFetchFailed",
		});
	});
});

describe("createAccount", () => {
	const account = {
		username: "jane",
		email: "jane@example.org",
		password: "Passw0rd!",
	};

	it("creates the account with its optional fields", async () => {
		post.mockResolvedValue({ data: {} });

		await expect(createAccount(account, { pronouns: "iel" })).resolves.toEqual({
			optionsSaved: true,
		});
		expect(post).toHaveBeenCalledTimes(1);
		expect(post).toHaveBeenCalledWith("/user/", {
			...account,
			pronouns: "iel",
		});
	});

	it("creates it without the optional fields when they alone are refused", async () => {
		post
			.mockRejectedValueOnce(
				apiError(400, "validation_error", ["max_length"], "pronouns"),
			)
			.mockResolvedValueOnce({ data: {} });

		await expect(createAccount(account, { pronouns: "iel" })).resolves.toEqual({
			optionsSaved: false,
		});
		expect(post).toHaveBeenNthCalledWith(2, "/user/", account);
	});

	it("throws the key of the code of the API, without a second try", async () => {
		post.mockRejectedValue(
			apiError(400, "validation_error", ["email_taken"], "email"),
		);

		await expect(
			createAccount(account, { pronouns: "iel" }),
		).rejects.toMatchObject({ key: "emailTaken" });
		expect(post).toHaveBeenCalledTimes(1);
	});

	it("says when the server does not answer", async () => {
		post.mockRejectedValue(new AxiosError("Network Error"));

		await expect(createAccount(account, {})).rejects.toMatchObject({
			key: "serverUnreachable",
		});
	});
});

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

	it("says the choice was not saved, whatever the code of the API", async () => {
		patch.mockRejectedValue(apiError(500, "server_error"));

		await expect(
			savePreferences(4, { writing_style: "inclusive" }),
		).rejects.toMatchObject({ key: "preferencesSaveFailed" });
	});
});

describe("updateProfile, for the optional data", () => {
	it("sends only what changes and returns the profile", async () => {
		const saved = aUser({ gender: null });
		patch.mockResolvedValue({ data: saved });

		const profile = await updateProfile(4, { gender: null });

		expect(patch).toHaveBeenCalledWith("/user/4/", { gender: null });
		expect(profile).toEqual(saved);
	});

	it("takes the message from the code of the API", async () => {
		patch.mockRejectedValue(
			apiError(400, "validation_error", ["max_length"], "gender"),
		);

		await expect(
			updateProfile(4, { gender: "x".repeat(51) }),
		).rejects.toMatchObject({ key: "invalidInput" });
	});

	it("has a general message when the API gives no code", async () => {
		patch.mockRejectedValue(new AxiosError("Network Error"));

		await expect(updateProfile(4, { status: "away" })).rejects.toMatchObject({
			key: "profileSaveFailed",
		});
	});
});
