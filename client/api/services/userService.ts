import { apiErrorFields } from "@/api/apiError";
import { AppError } from "@/i18n/errors";
import type { UserType } from "@/types/UserType";
import apiClient from "@/utils/api";
import { isAxiosError } from "axios";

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
		if (
			isAxiosError(error) &&
			apiErrorFields(error.response?.data).includes("username")
		) {
			throw new AppError("profileUsernameTaken");
		}
		throw new AppError("profileSaveFailed");
	}
};
