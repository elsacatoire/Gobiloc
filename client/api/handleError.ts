import { isAxiosError } from "axios";

const UNKNOWN = "Une erreur inattendue est survenue. Veuillez réessayer.";

// Turns anything thrown by an API call into a message for the user, in French.
export const handleError = (error: unknown): string => {
	if (isAxiosError(error)) {
		if (!error.response) {
			return "Le serveur ne répond pas. Vérifiez votre connexion et réessayez.";
		}
		if (error.response.status === 403) {
			return "Vous n'avez pas accès à ces données.";
		}
		if (error.response.status === 404) {
			return "Ces données sont introuvables.";
		}
		if (error.response.status === 429) {
			return "Trop de tentatives. Veuillez patienter avant de réessayer.";
		}
		return UNKNOWN;
	}

	// The services throw errors whose message is already written for the user.
	if (error instanceof Error && error.message) {
		return error.message;
	}

	if (typeof error === "string" && error) {
		return error;
	}

	return UNKNOWN;
};
