import { request } from "@/api/request";
import type { Locale, WritingStyle } from "@/i18n/config";
import { AppError } from "@/i18n/errors";
import type { AuthTokens } from "@/types/TokenType";
import type { ProfileDetails, UserType } from "@/types/UserType";
import apiClient from "@/utils/api";
import {
	type RegistrationOptions,
	onlyOptionsRefused,
	registrationError,
} from "@/utils/registration";

// The logged-in user. The API answers a list that holds them alone.
export const fetchCurrentUser = async (): Promise<UserType> => {
	const users = await request<UserType[]>(
		apiClient.get("/user/"),
		"userFetchFailed",
	);
	if (!Array.isArray(users) || !users[0]) {
		throw new AppError("invalidData");
	}
	return users[0];
};

// Creates an account, with the optional fields of the registration form.
// Not through `request`: the answer of a refusal says whether to try again,
// and registration has its own rule for the message (utils/registration).
// Optional fields never block the account: when the API refuses them and
// nothing else, the account is created without them, and `optionsSaved` is
// false.
export const createAccount = async (
	account: { username: string; email: string; password: string },
	options: RegistrationOptions,
): Promise<{ optionsSaved: boolean }> => {
	try {
		await apiClient.post("/user/", { ...account, ...options });
		return { optionsSaved: true };
	} catch (error) {
		if (!onlyOptionsRefused(error, options)) {
			throw new AppError(registrationError(error));
		}
	}
	try {
		await apiClient.post("/user/", account);
		return { optionsSaved: false };
	} catch (error) {
		throw new AppError(registrationError(error));
	}
};

export const deleteAccount = (userId: number): Promise<void> =>
	request(apiClient.delete(`/user/${userId}/`), "accountDeleteFailed");

// Saves the profile: the username, the avatar and the optional data. Only
// what is sent changes, and null deletes an optional item.
export const updateProfile = (
	userId: number,
	changes: Partial<ProfileDetails & { username: string; avatar: string }>,
): Promise<UserType> =>
	request(apiClient.patch(`/user/${userId}/`, changes), "profileSaveFailed");

// The API checks the current password, then the rules on the new one. The change
// ends every session of the user: the answer is the one this device goes on with.
export const changePassword = (
	userId: number,
	currentPassword: string,
	newPassword: string,
): Promise<AuthTokens> =>
	request(
		apiClient.post(`/user/${userId}/change-password/`, {
			current_password: currentPassword,
			new_password: newPassword,
		}),
		"passwordChangeFailed",
	);

// Keeps the language or the writing style the user chose in their account.
export const savePreferences = async (
	userId: number,
	preferences: { language?: Locale; writing_style?: WritingStyle },
): Promise<void> => {
	try {
		await apiClient.patch(`/user/${userId}/`, preferences);
	} catch {
		// Not through `request`: one message whatever the reason, which says
		// that the choice still applies in this browser.
		throw new AppError("preferencesSaveFailed");
	}
};
