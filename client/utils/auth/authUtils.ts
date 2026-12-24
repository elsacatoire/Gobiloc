export const getAuthToken = () => {
	if (typeof window !== "undefined") {
		const tokens = localStorage.getItem("authTokens");
		return tokens ? JSON.parse(tokens).access : null;
	}
	return null;
};

export const getRefreshToken = () => {
	if (typeof window !== "undefined") {
		const tokens = localStorage.getItem("authTokens");
		return tokens ? JSON.parse(tokens).refresh : null;
	}
	return null;
};

export const saveTokens = (access: string, refresh: string) => {
	if (typeof window !== "undefined") {
		const newTokens = JSON.stringify({ access, refresh });
		localStorage.setItem("authTokens", newTokens);
	}
};

// End the local session and go back to the login page. Called from outside
// React (the API client), so it cannot use the router hook.
export const clearSession = () => {
	if (typeof window === "undefined") return;
	localStorage.removeItem("authTokens");
	localStorage.removeItem("user");
	localStorage.removeItem("flatmates");
	if (window.location.pathname !== "/login") {
		// eslint-disable-next-line @next/next/no-location-assign-relative-destination -- called outside React, where the router is not available
		window.location.assign("/login");
	}
};
