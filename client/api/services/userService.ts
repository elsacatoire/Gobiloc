import { apiErrorKey } from "@/api/apiError";
import type { Locale, WritingStyle } from "@/i18n/config";
import { AppError } from "@/i18n/errors";
import type { ProfileDetails, UserType } from "@/types/UserType";
import apiClient from "@/utils/api";

export const fetchCurrentUser = async () => {
	//if (!user) return;
	try {
		const response = await apiClient.get("/user/");
		const user: UserType[] = response.data;
		return user;
	} catch (error) {
		throw new AppError("userFetchFailed");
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
