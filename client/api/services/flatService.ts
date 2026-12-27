import type { FlatType } from "@/types/FlatType";
import apiClient, { apiFlatClient } from "@/utils/api";

export const fetchFlatshare = async (): Promise<FlatType> => {
	try {
		const response = await apiFlatClient.get("/");
		return response.data;
	} catch (error) {
		throw new Error(
			"Erreur lors de la récupération des données de l'appartement. Veuillez réessayer.",
		);
	}
};

export const createFlat = async (flat: {
	name: string;
	description: string | null;
}): Promise<FlatType> => {
	try {
		const response = await apiClient.post("/flat/", flat);
		return response.data;
	} catch (error) {
		throw new Error(
			"Erreur lors de la création de la colocation. Veuillez réessayer.",
		);
	}
};

// The logged-in user leaves their flat. Their expenses stay in its budget.
export const leaveFlat = async (): Promise<void> => {
	try {
		await apiFlatClient.post("/leave/");
	} catch (error) {
		throw new Error(
			"Erreur lors du départ de la colocation. Veuillez réessayer.",
		);
	}
};
