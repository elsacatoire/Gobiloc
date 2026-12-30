import { forgetAccountPreferencesRead } from "@/i18n/preferences";
import type { AuthTokens, DecodedToken } from "@/types/TokenType";
import { jwtDecode } from "jwt-decode";

// The session of the browser: the only module that reads and writes
// localStorage. Two keys: the tokens, and the user decoded from the access
// token (docs/architecture.md, "On the client").
const TOKENS_KEY = "authTokens";
const USER_KEY = "user";

const hasStorage = () => typeof window !== "undefined";

const readTokens = (): Partial<AuthTokens> | null => {
	if (!hasStorage()) return null;
	const tokens = localStorage.getItem(TOKENS_KEY);
	return tokens ? (JSON.parse(tokens) as AuthTokens) : null;
};

export const getAuthToken = (): string | null => readTokens()?.access ?? null;

export const getRefreshToken = (): string | null =>
	readTokens()?.refresh ?? null;

export const saveTokens = (access: string, refresh: string) => {
	if (!hasStorage()) return;
	localStorage.setItem(TOKENS_KEY, JSON.stringify({ access, refresh }));
};

// The user changes without a new token when they create, join or leave a flat.
export const saveUser = (user: DecodedToken) => {
	if (!hasStorage()) return;
	localStorage.setItem(USER_KEY, JSON.stringify(user));
};

// At login: keeps the tokens and the user they describe, and returns that user.
export const saveSession = (tokens: AuthTokens): DecodedToken => {
	const user = jwtDecode<DecodedToken>(tokens.access);
	saveTokens(tokens.access, tokens.refresh);
	saveUser(user);
	return user;
};

// The flat of the stored user, or null: no session, no flat, unreadable data.
export const getFlatId = (): number | null => {
	if (!hasStorage()) return null;
	try {
		const user = JSON.parse(
			localStorage.getItem(USER_KEY) ?? "null",
		) as DecodedToken | null;
		return user?.flat_id ?? null;
	} catch {
		return null;
	}
};

// Everything the browser keeps for a session, removed together when it ends
// (logout, expired or unreadable session): the tokens, the user, and the flag
// of the account settings. The language and writing style cookies stay: they
// are the choices of the visitor (docs/design/browser-storage.md).
export const removeStoredSession = () => {
	if (!hasStorage()) return;
	localStorage.removeItem(TOKENS_KEY);
	localStorage.removeItem(USER_KEY);
	forgetAccountPreferencesRead();
};

// After a reload: the stored user, as long as the refresh token is not
// expired. A session that is expired or cannot be read is removed.
export const restoreSession = (): DecodedToken | null => {
	if (!hasStorage()) return null;
	try {
		const tokens = localStorage.getItem(TOKENS_KEY);
		const user = localStorage.getItem(USER_KEY);
		if (!tokens || !user) {
			return null;
		}
		const { refresh } = JSON.parse(tokens) as AuthTokens;
		if (jwtDecode<{ exp: number }>(refresh).exp > Date.now() / 1000) {
			return JSON.parse(user) as DecodedToken;
		}
	} catch {
		// Unreadable stored data: start logged out.
	}
	removeStoredSession();
	return null;
};

// End the local session and go back to the login page. Called from outside
// React (the API client), so it cannot use the router hook.
export const clearSession = () => {
	if (!hasStorage()) return;
	removeStoredSession();
	if (window.location.pathname !== "/login") {
		// eslint-disable-next-line @next/next/no-location-assign-relative-destination -- called outside React, where the router is not available
		window.location.assign("/login");
	}
};
