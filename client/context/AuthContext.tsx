import { fetchFlatshare } from "@/api/services/flatService";
import { fetchCurrentUser } from "@/api/services/userService";
import type { FlatType } from "@/types/FlatType";
import type { DecodedToken } from "@/types/TokenType";
import apiClient, { API_URL } from "@/utils/api";
import { getRefreshToken } from "@/utils/auth/authUtils";
import { jwtDecode } from "jwt-decode";
import { useRouter } from "next/navigation";
import { createContext, useEffect, useState } from "react";

const AuthContext = createContext<{
	user: DecodedToken | null;
	flatshare: FlatType | null;
	loginUser: (e: React.FormEvent<HTMLFormElement>) => Promise<void>;
	logoutUser: () => void;
	refreshUserData: () => Promise<void>;
	curentUserId: number | null;
	isReady: boolean;
}>({
	user: null,
	flatshare: null,
	loginUser: async () => {},
	logoutUser: () => {},
	refreshUserData: async () => {},
	curentUserId: null,
	isReady: false,
});

// /--- Component AuthProvider to wrap the app ---
export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
	const router = useRouter();
	const [user, setUser] = useState<DecodedToken | null>(null);
	const [curentUserId, setCurentUserId] = useState<number | null>(null);
	const [flatshare, setFlatshare] = useState<FlatType | null>(null);
	const [authTokens, setAuthTokens] = useState<string | null>(null);
	// False until the stored session has been read: guards wait for it.
	const [isReady, setReady] = useState(false);

	// Method to get the flatshare data
	const fetchFlatshareData = async () => {
		try {
			const data = await fetchFlatshare();
			setFlatshare(data);
		} catch (error) {
			console.error("Failed to fetch flatshare data", error);
		}
	};

	// Restore the session after a reload: the tokens and the user are kept in
	// localStorage. A session whose refresh token is expired is not restored.
	// The state is set from an effect on purpose: localStorage does not exist
	// while the server renders the page.
	/* eslint-disable react-hooks/set-state-in-effect */
	useEffect(() => {
		try {
			const storedTokens = localStorage.getItem("authTokens");
			const storedUser = localStorage.getItem("user");
			if (storedTokens && storedUser) {
				const refresh = jwtDecode<{ exp: number }>(
					JSON.parse(storedTokens).refresh,
				);
				if (refresh.exp > Date.now() / 1000) {
					const restoredUser: DecodedToken = JSON.parse(storedUser);
					setAuthTokens(storedTokens);
					setUser(restoredUser);
					setCurentUserId(restoredUser.user_id);
					if (restoredUser.flat_id) {
						fetchFlatshare()
							.then(setFlatshare)
							.catch(() => undefined);
					}
				} else {
					localStorage.removeItem("authTokens");
					localStorage.removeItem("user");
				}
			}
		} catch {
			// Unreadable stored data: start logged out.
			localStorage.removeItem("authTokens");
			localStorage.removeItem("user");
		}
		setReady(true);
	}, []);
	/* eslint-enable react-hooks/set-state-in-effect */

	// Method to log a user
	const loginUser = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();

		const target = e.target as HTMLFormElement;
		const email = (target.elements.namedItem("email") as HTMLInputElement)
			.value;
		const password = (target.elements.namedItem("password") as HTMLInputElement)
			.value;

		let response: Response;
		let data: { access: string; refresh: string };
		try {
			response = await fetch(`${API_URL}/token/`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					email: email,
					password: password,
				}),
			});
			data = await response.json();
		} catch {
			// The server did not answer, or not with JSON.
			alert("Connexion au serveur impossible. Veuillez réessayer plus tard.");
			return;
		}

		if (response.status === 200) {
			const decodedUser = jwtDecode<DecodedToken>(data.access);

			setAuthTokens(JSON.stringify(data));
			setUser(decodedUser);
			setCurentUserId(decodedUser.user_id);
			localStorage.setItem("authTokens", JSON.stringify(data));
			localStorage.setItem("user", JSON.stringify(decodedUser));

			if (decodedUser.flat_id) {
				fetchFlatshareData();
			}
			router.push("/");
		} else {
			alert("Login failed");
		}
	};

	// Method to update the user data
	const updateUser = async () => {
		try {
			const response = await fetchCurrentUser();
			// The user route does not send the id: keep the one of the token.
			const userData = {
				user_id: user?.user_id ?? curentUserId ?? 0,
				username: response[0].username,
				flat_id: response[0].flat_share_id,
				avatar: response[0].avatar,
				token_type: user?.token_type || "",
				exp: user?.exp || 0,
				iat: user?.iat || 0,
				jti: user?.jti || "",
			};
			setUser(userData);
			localStorage.setItem("user", JSON.stringify(userData));
			return userData.flat_id;
		} catch (error) {
			console.error("error", error);
			return user?.flat_id ?? null;
		}
	};

	// Read the user again after they created, joined or left a flat.
	const refreshUserData = async () => {
		const flatId = await updateUser();
		if (flatId) {
			await fetchFlatshareData();
		} else {
			setFlatshare(null);
			localStorage.removeItem("flatmates");
		}
	};

	// Method to logout the user
	const logoutUser = () => {
		// Revoke the refresh token on the server. The local logout does not wait
		// for the answer and happens even when the request fails.
		const refreshToken = getRefreshToken();
		if (refreshToken) {
			apiClient
				.post("/token/logout/", { refresh: refreshToken })
				.catch(() => undefined);
		}
		router.push("/login");
		localStorage.removeItem("authTokens");
		localStorage.removeItem("user");
		localStorage.removeItem("flatmates");
		setUser(null);
		console.log("Logged out");
	};

	const contextData = {
		user,
		flatshare,
		loginUser,
		logoutUser,
		refreshUserData,
		curentUserId,
		isReady,
	};

	return (
		<AuthContext.Provider value={contextData}>{children}</AuthContext.Provider>
	);
};

export default AuthContext;
