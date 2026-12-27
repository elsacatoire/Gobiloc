import { isAxiosError } from "axios";

export const PASSWORD_RULES =
	"Au moins 8 caractères, pas uniquement des chiffres. Les caractères spéciaux sont acceptés.";

// Checks made before the request. The server has the last word: it also
// refuses common passwords and passwords close to the username or email.
export const checkRegistration = (fields: {
	username: string;
	email: string;
	password: string;
	consent: boolean;
}): string | null => {
	if (!fields.username.trim()) {
		return "Veuillez choisir un nom.";
	}
	if (!/^\S+@\S+\.\S+$/.test(fields.email.trim())) {
		return "Veuillez entrer une adresse email valide.";
	}
	if (fields.password.length < 8) {
		return "Le mot de passe doit contenir au moins 8 caractères.";
	}
	if (/^\d+$/.test(fields.password)) {
		return "Le mot de passe ne peut pas contenir uniquement des chiffres.";
	}
	if (!fields.consent) {
		return "Vous devez accepter les conditions générales et la politique de confidentialité.";
	}
	return null;
};

// The message for a refused registration, from the answer of the server.
export const registrationError = (error: unknown): string => {
	if (!isAxiosError(error) || !error.response) {
		return "Le serveur ne répond pas. Vérifiez votre connexion et réessayez.";
	}
	const { status, data } = error.response;
	if (status === 429) {
		return "Trop de tentatives. Veuillez patienter avant de réessayer.";
	}
	if (status === 409 && data?.email) {
		return "Un compte existe déjà avec cette adresse email.";
	}
	if (status === 409 && data?.username) {
		return "Ce nom est déjà pris.";
	}
	if (data?.password) {
		return "Ce mot de passe est refusé : il est trop courant, ou trop proche de votre nom ou de votre email.";
	}
	if (data?.email) {
		return "Cette adresse email est refusée.";
	}
	if (data?.username) {
		return "Ce nom est refusé.";
	}
	return "L'inscription a échoué. Veuillez réessayer.";
};
