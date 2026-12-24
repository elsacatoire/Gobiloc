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
		console.log("error servce");
		throw new Error("Impossible de récupérer les données de l'utilisateur.");
	}
};

export const deleteAccount = async (userId: number): Promise<void> => {
	try {
		await apiClient.delete(`/user/${userId}/`);
	} catch (error) {
		throw new Error(
			"Erreur lors de la suppression du compte. Veuillez réessayer.",
		);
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
		if (isAxiosError(error) && error.response?.data?.username) {
			throw new Error("Ce pseudo est déjà pris.");
		}
		throw new Error(
			"Erreur lors de l'enregistrement du profil. Veuillez réessayer.",
		);
	}
};
