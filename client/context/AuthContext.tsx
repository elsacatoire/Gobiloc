"use client";

import { handleError } from "@/api/handleError";
import { currentUserQuery } from "@/api/queries";
import {
	login as requestTokens,
	logout as revokeToken,
} from "@/api/services/authService";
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
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { createContext, useEffect, useState } from "react";

// What the user can change of their session without a new token.
type UserChanges = Partial<
	Pick<DecodedToken, "username" | "avatar" | "flat_id">
>;

const AuthContext = createContext<{
	user: DecodedToken | null;
	login: (email: string, password: string) => Promise<ErrorKey | null>;
	logoutUser: () => void;
	updateUser: (changes: UserChanges) => void;
	refreshUserData: () => Promise<void>;
	isReady: boolean;
}>({
	user: null,
	login: async () => null,
	logoutUser: () => {},
	updateUser: () => {},
	refreshUserData: async () => {},
	isReady: false,
});

// /--- Component AuthProvider to wrap the app ---
export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
	const router = useRouter();
	const queryClient = useQueryClient();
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
			const account = await queryClient.fetchQuery(currentUserQuery());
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
		// Nothing read for another account is shown to this one.
		queryClient.clear();
		setUser(saveSession(tokens));

		const choicesChanged = await applyAccountChoices();
		router.push("/");
		if (choicesChanged) {
			// After the navigation: renders the app in the choices of the account.
			router.refresh();
		}
		return null;
	};

	// Change the user of the session with what the API has just answered.
	const updateUser = (changes: UserChanges) => {
		if (!user) return;
		const changed = { ...user, ...changes };
		setUser(changed);
		saveUser(changed);
	};

	// Read the user again after they joined a flat: the API does not answer
	// which one.
	const refreshUserData = async () => {
		try {
			const account = await queryClient.fetchQuery({
				...currentUserQuery(),
				staleTime: 0,
			});
			updateUser({
				username: account.username,
				avatar: account.avatar,
				flat_id: account.flat_share_id,
			});
		} catch (error) {
			console.error("error", error);
		}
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
		queryClient.clear();
		setUser(null);
	};

	const contextData = {
		user,
		login,
		logoutUser,
		updateUser,
		refreshUserData,
		isReady,
	};

	return (
		<AuthContext.Provider value={contextData}>{children}</AuthContext.Provider>
	);
};

export default AuthContext;
