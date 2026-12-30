import { apiErrorKey } from "@/api/apiError";
import { request } from "@/api/request";
import { AppError } from "@/i18n/errors";
import type { AuthTokens } from "@/types/TokenType";
import apiClient, { apiPublicClient } from "@/utils/api";
import { isAxiosError } from "axios";

// Asks for the tokens of an account. The caller keeps them (utils/auth/session).
// Not through `request`: a server that does not answer has its own message
// here, the one case where no status has a meaning.
export const login = async (
	email: string,
	password: string,
): Promise<AuthTokens> => {
	try {
		const response = await apiPublicClient.post<AuthTokens>("/token/", {
			email,
			password,
		});
		return response.data;
	} catch (error) {
		const answer = isAxiosError(error) ? error.response : undefined;
		// The server did not answer, or not with JSON.
		if (!answer || typeof answer.data !== "object" || answer.data === null) {
			throw new AppError("loginServerUnreachable");
		}
		throw new AppError(apiErrorKey(error) ?? "loginInvalid");
	}
};

// Revokes a refresh token on the server, so it cannot give new access tokens.
export const logout = (refreshToken: string): Promise<void> =>
	request(
		apiClient.post("/token/logout/", { refresh: refreshToken }),
		"unknown",
	);
