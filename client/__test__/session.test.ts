import {
	clearSession,
	getAuthToken,
	getFlatId,
	getRefreshToken,
	removeStoredSession,
	restoreSession,
	saveSession,
	saveTokens,
	saveUser,
} from "@/utils/auth/session";
import { aSessionUser } from "./fixtures/user";
import { inOneHour, makeToken, oneHourAgo } from "./helpers/token";

const jane = aSessionUser();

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

describe("saveSession", () => {
	it("keeps the tokens and the user of the access token", () => {
		const tokens = {
			// The API writes the id as a text in the token.
			access: makeToken({ ...jane, user_id: String(jane.user_id) }),
			refresh: makeToken({ exp: inOneHour() }),
		};

		const user = saveSession(tokens);

		expect(user).toEqual(jane);
		expect(JSON.parse(localStorage.getItem("authTokens") ?? "{}")).toEqual(
			tokens,
		);
		expect(JSON.parse(localStorage.getItem("user") ?? "{}")).toEqual(jane);
	});
});

describe("getFlatId", () => {
	it("is the flat of the stored user", () => {
		saveUser(jane);

		expect(getFlatId()).toBe(2);
	});

	it("is null without a user, without a flat or with unreadable data", () => {
		expect(getFlatId()).toBeNull();

		saveUser({ ...jane, flat_id: null });
		expect(getFlatId()).toBeNull();

		localStorage.setItem("user", "not json");
		expect(getFlatId()).toBeNull();
	});
});

describe("restoreSession", () => {
	const store = (refreshExp: number) => {
		saveTokens(
			makeToken({ exp: oneHourAgo() }),
			makeToken({ exp: refreshExp }),
		);
		saveUser(jane);
	};

	it("returns the stored user while the refresh token is valid", () => {
		store(inOneHour());

		expect(restoreSession()).toEqual(jane);
	});

	it("turns into a number the id of a session stored as a text", () => {
		saveTokens("access", makeToken({ exp: inOneHour() }));
		localStorage.setItem(
			"user",
			JSON.stringify({ ...jane, user_id: String(jane.user_id) }),
		);

		expect(restoreSession()).toEqual(jane);
	});

	it("returns null without a stored session", () => {
		expect(restoreSession()).toBeNull();
	});

	it("removes a session whose refresh token is expired", () => {
		store(oneHourAgo());
		sessionStorage.setItem("accountPreferencesRead", "1");

		expect(restoreSession()).toBeNull();
		expect(localStorage.length).toBe(0);
		// The next session reads the account again.
		expect(sessionStorage.length).toBe(0);
	});

	it("removes a session that cannot be read", () => {
		localStorage.setItem("authTokens", "not json");
		localStorage.setItem("user", "{}");

		expect(restoreSession()).toBeNull();
		expect(localStorage.length).toBe(0);
	});
});

describe("removeStoredSession", () => {
	it("removes everything the browser kept for the session", () => {
		saveTokens("access-1", "refresh-1");
		saveUser(jane);
		sessionStorage.setItem("accountPreferencesRead", "1");

		removeStoredSession();

		expect(localStorage.length).toBe(0);
		expect(sessionStorage.length).toBe(0);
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
