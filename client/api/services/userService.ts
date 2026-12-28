import { apiErrorKey } from "@/api/apiError";
import type { Locale, WritingStyle } from "@/i18n/config";
import { AppError } from "@/i18n/errors";
import type { ProfileDetails, UserType } from "@/types/UserType";
import apiClient from "@/utils/api";
import {
	type RegistrationOptions,
	onlyOptionsRefused,
	registrationError,
} from "@/utils/registration";

// The logged-in user. The API answers a list that holds them alone.
export const fetchCurrentUser = async (): Promise<UserType> => {
	let users: UserType[];
	try {
		const response = await apiClient.get("/user/");
		users = response.data;
	} catch (error) {
		throw new AppError("userFetchFailed");
	}
	if (!Array.isArray(users) || !users[0]) {
		throw new AppError("invalidData");
	}
	return users[0];
};

// Creates an account, with the optional fields of the registration form.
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

export const deleteAccount = async (userId: number): Promise<void> => {
	try {
		await apiClient.delete(`/user/${userId}/`);
	} catch (error) {
		throw new AppError("accountDeleteFailed");
	}
};

export const updateProfile = async (
	userId: number,
	profile: { username: string; avatar: string },
): Promise<UserType> => {
	try {
		const response = await apiClient.patch(`/user/${userId}/`, profile);
		return response.data;
	} catch (error) {
		throw new AppError(apiErrorKey(error) ?? "profileSaveFailed");
	}
};

// Saves optional data of the profile: only what is sent changes, and null
// deletes an item.
export const saveProfileDetails = async (
	userId: number,
	details: Partial<ProfileDetails>,
): Promise<UserType> => {
	try {
		const response = await apiClient.patch(`/user/${userId}/`, details);
		return response.data;
	} catch (error) {
		throw new AppError(apiErrorKey(error) ?? "profileSaveFailed");
	}
};

// Keeps the language or the writing style the user chose in their account.
export const savePreferences = async (
	userId: number,
	preferences: { language?: Locale; writing_style?: WritingStyle },
): Promise<void> => {
	try {
		await apiClient.patch(`/user/${userId}/`, preferences);
	} catch (error) {
		// One message whatever the reason: the choice still applies in this browser.
		throw new AppError("preferencesSaveFailed");
	}
};
