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
import type { AuthTokens, DecodedToken } from "@/types/token";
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

type UserChanges = Partial<
	Pick<DecodedToken, "username" | "avatar" | "flat_id">
>;

const AuthContext = createContext<{
	user: DecodedToken | null;
	login: (email: string, password: string) => Promise<ErrorKey | null>;
	logoutUser: () => void;
	updateUser: (changes: UserChanges) => void;
	isReady: boolean;
}>({
	user: null,
	login: () => Promise.resolve(null),
	logoutUser: () => {},
	updateUser: () => {},
	isReady: false,
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
	const router = useRouter();
	const queryClient = useQueryClient();
	const [user, setUser] = useState<DecodedToken | null>(null);
	// False until the stored session has been read: guards wait for it.
	const [isReady, setIsReady] = useState(false);

	// The account is the source of truth for the language and the writing style; the server
	// reads them in cookies. True when a cookie changed: the page must be asked again.
	const applyAccountChoices = async (): Promise<boolean> => {
		try {
			const account = await queryClient.query(currentUserQuery());
			markAccountPreferencesRead();
			return applyAccountPreferences(account);
		} catch {
			return false;
		}
	};

	// In an effect: the storage does not exist while the server renders the page.
	/* eslint-disable react-hooks/set-state-in-effect */
	// biome-ignore lint/correctness/useExhaustiveDependencies: runs once, when the page loads
	useEffect(() => {
		const restoredUser = restoreSession();
		if (restoredUser) {
			setUser(restoredUser);
			// The choices may have changed on another device: read once per browser session.
			if (!accountPreferencesWereRead()) {
				void applyAccountChoices().then((changed) => {
					if (changed) {
						router.refresh();
					}
				});
			}
		}
		setIsReady(true);
		// eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, when the page loads
	}, []);
	/* eslint-enable react-hooks/set-state-in-effect */

	// Null on success, or the key of the message to show.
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
			// After the navigation, to render the app in the choices of the account.
			router.refresh();
		}
		return null;
	};

	const updateUser = (changes: UserChanges) => {
		if (!user) return;
		const changed = { ...user, ...changes };
		setUser(changed);
		saveUser(changed);
	};

	const logoutUser = () => {
		// The local logout does not wait for the server, and happens even when it fails.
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
		isReady,
	};

	return (
		<AuthContext.Provider value={contextData}>{children}</AuthContext.Provider>
	);
};

export default AuthContext;
