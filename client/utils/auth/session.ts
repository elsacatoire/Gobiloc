import { forgetAccountPreferencesRead } from "@/i18n/preferences";
import type { AuthTokens, DecodedToken } from "@/types/token";
import { jwtDecode } from "jwt-decode";

// The only module that reads and writes localStorage (docs/architecture.md, "On the client").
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

// The token holds the id as a text, everything else in the API as a number.
type Claims = Omit<DecodedToken, "user_id"> & { user_id: string | number };
const toUser = (claims: Claims): DecodedToken => ({
	...claims,
	user_id: Number(claims.user_id),
});

export const saveSession = (tokens: AuthTokens): DecodedToken => {
	const user = toUser(jwtDecode<Claims>(tokens.access));
	saveTokens(tokens.access, tokens.refresh);
	saveUser(user);
	return user;
};

// Null: no session, no flat, or unreadable data.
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

// The language and writing style cookies stay: they are the choices of the visitor
// (docs/design/browser-storage.md).
export const removeStoredSession = () => {
	if (!hasStorage()) return;
	localStorage.removeItem(TOKENS_KEY);
	localStorage.removeItem(USER_KEY);
	forgetAccountPreferencesRead();
};

// A session that is expired or cannot be read is removed.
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
			return toUser(JSON.parse(user) as Claims);
		}
	} catch {
		// Unreadable data: start logged out.
	}
	removeStoredSession();
	return null;
};

// Called from outside React (the API client), so it cannot use the router hook.
export const clearSession = () => {
	if (!hasStorage()) return;
	removeStoredSession();
	if (window.location.pathname !== "/login") {
		// eslint-disable-next-line @next/next/no-location-assign-relative-destination -- called outside React, where the router is not available
		window.location.assign("/login");
	}
};
