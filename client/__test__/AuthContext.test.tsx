import { fetchCurrentUser, savePreferences } from "@/api/services/userService";
import AuthContext, { AuthProvider } from "@/context/AuthContext";
import apiClient from "@/utils/api";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { useContext } from "react";
import { clearCookies } from "./helpers/cookies";
import { inOneHour, makeToken, oneHourAgo } from "./helpers/token";

const push = jest.fn();
const refresh = jest.fn();

jest.mock("next/navigation", () => ({
	useRouter: () => ({ push, refresh }),
}));
jest.mock("@/utils/api", () => ({
	__esModule: true,
	API_URL: "http://api.test/api/v1",
	default: { post: jest.fn(() => Promise.resolve({})) },
}));
jest.mock("@/api/services/flatService", () => ({
	fetchFlatshare: jest.fn(() => Promise.resolve({ id: 2, name: "Rue Malbec" })),
}));
jest.mock("@/api/services/userService", () => ({
	fetchCurrentUser: jest.fn(),
	savePreferences: jest.fn(),
}));

const currentUser = fetchCurrentUser as jest.Mock;

const fetchMock = jest.fn();
global.fetch = fetchMock;

const answer = (status: number, body: unknown) =>
	Promise.resolve({ status, json: () => Promise.resolve(body) });

// Shows the state of the context and keeps its functions for the test.
let auth: React.ContextType<typeof AuthContext>;
const Probe = () => {
	const value = useContext(AuthContext);
	// eslint-disable-next-line react-hooks/globals -- test probe: hands the context to the test
	auth = value;
	return (
		<p>
			{value.isReady ? "ready" : "loading"}:{value.user?.username ?? "nobody"}
		</p>
	);
};

const renderProvider = async () => {
	render(
		<AuthProvider>
			<Probe />
		</AuthProvider>,
	);
	await screen.findByText(/^ready:/);
};

const tokens = () => ({
	access: makeToken({
		user_id: 4,
		username: "jane",
		flat_id: 2,
		exp: inOneHour(),
	}),
	refresh: makeToken({ exp: inOneHour() }),
});

beforeEach(() => {
	localStorage.clear();
	sessionStorage.clear();
	clearCookies();
	(savePreferences as jest.Mock).mockClear();
	fetchMock.mockReset();
	currentUser.mockReset();
	push.mockClear();
	refresh.mockClear();
});

describe("login", () => {
	it("stores the session and opens the app", async () => {
		const session = tokens();
		fetchMock.mockReturnValue(answer(200, session));
		await renderProvider();

		let message: string | null = "not called";
		await act(async () => {
			message = await auth.login("jane@example.org", "Passw0rd!");
		});

		expect(message).toBeNull();
		expect(fetchMock).toHaveBeenCalledWith(
			"http://api.test/api/v1/token/",
			expect.objectContaining({
				method: "POST",
				body: JSON.stringify({
					email: "jane@example.org",
					password: "Passw0rd!",
				}),
			}),
		);
		expect(JSON.parse(localStorage.getItem("authTokens") ?? "{}")).toEqual(
			session,
		);
		expect(JSON.parse(localStorage.getItem("user") ?? "{}").flat_id).toBe(2);
		expect(screen.getByText("ready:jane")).toBeInTheDocument();
		expect(push).toHaveBeenCalledWith("/");
	});

	it.each([
		[401, "loginInvalid"],
		[429, "tooManyAttempts"],
	])("returns an error key for a %i answer", async (status, expected) => {
		fetchMock.mockReturnValue(answer(status, { detail: "refused" }));
		await renderProvider();

		let message: string | null = null;
		await act(async () => {
			message = await auth.login("jane@example.org", "wrong");
		});

		expect(message).toBe(expected);
		expect(localStorage.getItem("authTokens")).toBeNull();
		expect(push).not.toHaveBeenCalled();
	});

	it("renders the app in the language and writing style of the account", async () => {
		fetchMock.mockReturnValue(answer(200, tokens()));
		currentUser.mockResolvedValue([
			{ username: "jane", language: "en", writing_style: "inclusive" },
		]);
		await renderProvider();

		await act(async () => {
			await auth.login("jane@example.org", "Passw0rd!");
		});

		expect(document.cookie).toContain("locale=en");
		expect(document.cookie).toContain("writing=inclusive");
		expect(push).toHaveBeenCalledWith("/");
		expect(refresh).toHaveBeenCalled();
	});

	it("keeps the cookies of the browser for an account that never chose", async () => {
		document.cookie = "locale=en; path=/";
		fetchMock.mockReturnValue(answer(200, tokens()));
		currentUser.mockResolvedValue([
			{ username: "jane", language: null, writing_style: null },
		]);
		await renderProvider();

		await act(async () => {
			await auth.login("jane@example.org", "Passw0rd!");
		});

		expect(document.cookie).toBe("locale=en");
		expect(push).toHaveBeenCalledWith("/");
		expect(refresh).not.toHaveBeenCalled();
		// Only a change of a switch saves a choice in the account.
		expect(savePreferences).not.toHaveBeenCalled();
	});

	it("logs in when the choices of the account cannot be read", async () => {
		fetchMock.mockReturnValue(answer(200, tokens()));
		currentUser.mockRejectedValue(new Error("userFetchFailed"));
		await renderProvider();

		let message: string | null = "not called";
		await act(async () => {
			message = await auth.login("jane@example.org", "Passw0rd!");
		});

		expect(message).toBeNull();
		expect(document.cookie).toBe("");
		expect(push).toHaveBeenCalledWith("/");
	});

	it("returns an error key when the server does not answer", async () => {
		fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
		await renderProvider();

		let message: string | null = null;
		await act(async () => {
			message = await auth.login("jane@example.org", "Passw0rd!");
		});

		expect(message).toBe("loginServerUnreachable");
	});
});

describe("stored session", () => {
	const store = (refreshExp: number) => {
		localStorage.setItem(
			"authTokens",
			JSON.stringify({
				access: makeToken({ exp: oneHourAgo() }),
				refresh: makeToken({ exp: refreshExp }),
			}),
		);
		localStorage.setItem(
			"user",
			JSON.stringify({ user_id: 4, username: "jane", flat_id: null }),
		);
	};

	it("is restored after a reload", async () => {
		store(inOneHour());

		await renderProvider();

		expect(screen.getByText("ready:jane")).toBeInTheDocument();
	});

	it("takes the choices of the account, changed on another device", async () => {
		store(inOneHour());
		currentUser.mockResolvedValue([
			{ username: "jane", language: "en", writing_style: null },
		]);

		await renderProvider();

		await waitFor(() => expect(refresh).toHaveBeenCalled());
		expect(document.cookie).toBe("locale=en");
	});

	it("reads the account once per browser session, not at every reload", async () => {
		store(inOneHour());
		currentUser.mockResolvedValue([
			{ username: "jane", language: "en", writing_style: null },
		]);

		await renderProvider();
		await waitFor(() => expect(currentUser).toHaveBeenCalledTimes(1));
		await waitFor(() => expect(refresh).toHaveBeenCalled());
		cleanup();
		await renderProvider();

		expect(currentUser).toHaveBeenCalledTimes(1);
		expect(document.cookie).toBe("locale=en");
	});

	it("reads the account again at the next reload when the read failed", async () => {
		store(inOneHour());
		currentUser.mockRejectedValueOnce(new Error("userFetchFailed"));
		currentUser.mockResolvedValue([
			{ username: "jane", language: "en", writing_style: null },
		]);

		await renderProvider();
		await waitFor(() => expect(currentUser).toHaveBeenCalledTimes(1));
		cleanup();
		await renderProvider();

		await waitFor(() => expect(refresh).toHaveBeenCalled());
		expect(currentUser).toHaveBeenCalledTimes(2);
	});

	it("is dropped when its refresh token is expired", async () => {
		store(oneHourAgo());
		sessionStorage.setItem("accountPreferencesRead", "1");

		await renderProvider();

		expect(screen.getByText("ready:nobody")).toBeInTheDocument();
		expect(localStorage.getItem("authTokens")).toBeNull();
		expect(localStorage.getItem("user")).toBeNull();
		// The next session reads the account again.
		expect(sessionStorage.getItem("accountPreferencesRead")).toBeNull();
	});

	it("is dropped when it cannot be read", async () => {
		localStorage.setItem("authTokens", "not json");
		localStorage.setItem("user", "{}");

		await renderProvider();

		expect(screen.getByText("ready:nobody")).toBeInTheDocument();
	});
});

describe("logout", () => {
	it("revokes the refresh token, clears the session and opens the login page", async () => {
		const session = tokens();
		fetchMock.mockReturnValue(answer(200, session));
		await renderProvider();
		await act(async () => {
			await auth.login("jane@example.org", "Passw0rd!");
		});

		act(() => auth.logoutUser());

		expect(apiClient.post).toHaveBeenCalledWith("/token/logout/", {
			refresh: session.refresh,
		});
		expect(localStorage.getItem("authTokens")).toBeNull();
		expect(localStorage.getItem("user")).toBeNull();
		await waitFor(() =>
			expect(screen.getByText("ready:nobody")).toBeInTheDocument(),
		);
		expect(push).toHaveBeenLastCalledWith("/login");
	});

	it("reads the account again at the next login", async () => {
		fetchMock.mockReturnValue(answer(200, tokens()));
		currentUser.mockResolvedValue([
			{ username: "jane", language: "en", writing_style: null },
		]);
		await renderProvider();
		await act(async () => {
			await auth.login("jane@example.org", "Passw0rd!");
		});
		expect(sessionStorage.getItem("accountPreferencesRead")).toBe("1");

		act(() => auth.logoutUser());

		expect(sessionStorage.getItem("accountPreferencesRead")).toBeNull();
		// The cookie stays: it is the only store of a visitor.
		expect(document.cookie).toBe("locale=en");
	});
});
