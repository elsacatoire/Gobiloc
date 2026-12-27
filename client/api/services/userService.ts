import type { UserType } from "@/types/UserType";
import apiClient from "@/utils/api";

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
