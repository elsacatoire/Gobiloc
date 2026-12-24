import {
	clearSession,
	getAuthToken,
	getRefreshToken,
	saveTokens,
} from "@/utils/auth/authUtils";

beforeEach(() => localStorage.clear());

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
	it("removes the tokens, the user and the flatmates", () => {
		// On the login page already: no navigation, which jsdom cannot do.
		window.history.pushState({}, "", "/login");
		saveTokens("access-1", "refresh-1");
		localStorage.setItem("user", "{}");
		localStorage.setItem("flatmates", "[]");

		clearSession();

		expect(localStorage.length).toBe(0);
	});
});
