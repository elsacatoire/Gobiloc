import { AppError } from "@/i18n/errors";
import type { AuthTokens } from "@/types/TokenType";
import apiClient, { apiPublicClient } from "@/utils/api";
import { isAxiosError } from "axios";

// Asks for the tokens of an account. The caller keeps them (utils/auth/session).
export const login = async (
	email: string,
	password: string,
): Promise<AuthTokens> => {
	try {
		const response = await apiPublicClient.post("/token/", { email, password });
		return response.data;
	} catch (error) {
		const answer = isAxiosError(error) ? error.response : undefined;
		// The server did not answer, or not with JSON.
		if (!answer || typeof answer.data !== "object" || answer.data === null) {
			throw new AppError("loginServerUnreachable");
		}
		if (answer.status === 429) {
			throw new AppError("tooManyAttempts");
		}
		throw new AppError("loginInvalid");
	}
};

// Revokes a refresh token on the server, so it cannot give new access tokens.
export const logout = async (refreshToken: string): Promise<void> => {
	await apiClient.post("/token/logout/", { refresh: refreshToken });
};
