"use client";

import { handleError } from "@/api/handleError";
import {
	login as requestTokens,
	logout as revokeToken,
} from "@/api/services/authService";
import { fetchCurrentUser } from "@/api/services/userService";
import type { ErrorKey } from "@/i18n/errors";
import {
	accountPreferencesWereRead,
	applyAccountPreferences,
	markAccountPreferencesRead,
} from "@/i18n/preferences";
import type { AuthTokens, DecodedToken } from "@/types/TokenType";
import {
	getRefreshToken,
	removeStoredSession,
	restoreSession,
	saveSession,
	saveUser,
} from "@/utils/auth/session";
import { useRouter } from "next/navigation";
import { createContext, useEffect, useState } from "react";

const AuthContext = createContext<{
	user: DecodedToken | null;
	login: (email: string, password: string) => Promise<ErrorKey | null>;
	logoutUser: () => void;
	refreshUserData: () => Promise<void>;
	isReady: boolean;
}>({
	user: null,
	login: async () => null,
	logoutUser: () => {},
	refreshUserData: async () => {},
	isReady: false,
});

// /--- Component AuthProvider to wrap the app ---
export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
	const router = useRouter();
	const [user, setUser] = useState<DecodedToken | null>(null);
	// False until the stored session has been read: guards wait for it.
	const [isReady, setReady] = useState(false);

	// Copy the language and the writing style of the account, the source of
	// truth for a logged-in user, to the cookies the server layout reads. True
	// when a cookie changed: the page must then be asked again. A failure
	// leaves the cookies as they are, and the account is read again at the
	// next load.
	const applyAccountChoices = async (): Promise<boolean> => {
		try {
			const account = await fetchCurrentUser();
			markAccountPreferencesRead();
			return applyAccountPreferences(account);
		} catch {
			return false;
		}
	};

	// Restore the session after a reload, as long as its refresh token is not
	// expired. The state is set from an effect on purpose: the storage does
	// not exist while the server renders the page.
	/* eslint-disable react-hooks/set-state-in-effect */
	// biome-ignore lint/correctness/useExhaustiveDependencies: runs once, when the page loads
	useEffect(() => {
		const restoredUser = restoreSession();
		if (restoredUser) {
			setUser(restoredUser);
			// The choices may have changed on another device: the account
			// is read once per browser session, not at every page load.
			if (!accountPreferencesWereRead()) {
				applyAccountChoices().then((changed) => {
					if (changed) {
						router.refresh();
					}
				});
			}
		}
		setReady(true);
		// eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, when the page loads
	}, []);
	/* eslint-enable react-hooks/set-state-in-effect */

	// Log a user in. Returns null on success, or the key of the message to show.
	const login = async (
		email: string,
		password: string,
	): Promise<ErrorKey | null> => {
		let tokens: AuthTokens;
		try {
			tokens = await requestTokens(email, password);
		} catch (error) {
			return handleError(error);
		}
		setUser(saveSession(tokens));

		const choicesChanged = await applyAccountChoices();
		router.push("/");
		if (choicesChanged) {
			// After the navigation: renders the app in the choices of the account.
			router.refresh();
		}
		return null;
	};

	// Method to update the user data
	const updateUser = async () => {
		try {
			const account = await fetchCurrentUser();
			// The user route does not send the id: keep the one of the token.
			const userData = {
				user_id: user?.user_id ?? 0,
				username: account.username,
				flat_id: account.flat_share_id,
				avatar: account.avatar,
				token_type: user?.token_type || "",
				exp: user?.exp || 0,
				iat: user?.iat || 0,
				jti: user?.jti || "",
			};
			setUser(userData);
			saveUser(userData);
			return userData.flat_id;
		} catch (error) {
			console.error("error", error);
			return user?.flat_id ?? null;
		}
	};

	// Read the user again after they created, joined or left a flat.
	const refreshUserData = async () => {
		await updateUser();
	};

	// Method to logout the user
	const logoutUser = () => {
		// Revoke the refresh token on the server. The local logout does not wait
		// for the answer and happens even when the request fails.
		const refreshToken = getRefreshToken();
		if (refreshToken) {
			revokeToken(refreshToken).catch(() => undefined);
		}
		router.push("/login");
		removeStoredSession();
		setUser(null);
	};

	const contextData = {
		user,
		login,
		logoutUser,
		refreshUserData,
		isReady,
	};

	return (
		<AuthContext.Provider value={contextData}>{children}</AuthContext.Provider>
	);
};

export default AuthContext;
