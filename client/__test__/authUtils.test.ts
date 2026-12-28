import {
	clearSession,
	getAuthToken,
	getRefreshToken,
	saveTokens,
} from "@/utils/auth/authUtils";

beforeEach(() => {
	localStorage.clear();
	sessionStorage.clear();
});

describe("tokens in localStorage", () => {
	it("returns null without a session", () => {
		expect(getAuthToken()).toBeNull();
		expect(getRefreshToken()).toBeNull();
	});

	it("reads back what was saved", () => {
		saveTokens("access-1", "refresh-1");

		expect(getAuthToken()).toBe("access-1");
		expect(getRefreshToken()).toBe("refresh-1");
	});
});

describe("clearSession", () => {
	it("removes everything the browser kept for the session", () => {
		// On the login page already: no navigation, which jsdom cannot do.
		window.history.pushState({}, "", "/login");
		saveTokens("access-1", "refresh-1");
		localStorage.setItem("user", "{}");
		sessionStorage.setItem("accountPreferencesRead", "1");

		clearSession();

		expect(localStorage.length).toBe(0);
		expect(sessionStorage.length).toBe(0);
	});
});
