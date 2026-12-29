import { checklistsQuery, currentUserQuery } from "@/api/queries";
import { createQueryClient } from "@/api/queryClient";
import { login, logout } from "@/api/services/authService";
import { fetchCurrentUser, savePreferences } from "@/api/services/userService";
import AuthContext, { AuthProvider } from "@/context/AuthContext";
import { AppError } from "@/i18n/errors";
import { type QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { useContext } from "react";
import { aChecklist } from "./fixtures/checklist";
import { aSessionUser, aUser } from "./fixtures/user";
import { clearCookies } from "./helpers/cookies";
import { router } from "./helpers/navigation";
import { inOneHour, makeToken, oneHourAgo } from "./helpers/token";

jest.mock(
	"next/navigation",
	() => jest.requireActual("./helpers/navigation").nextNavigation,
);
jest.mock("@/api/services/authService", () => ({
	login: jest.fn(),
	logout: jest.fn(() => Promise.resolve()),
}));
jest.mock("@/api/services/userService", () => ({
	fetchCurrentUser: jest.fn(),
	savePreferences: jest.fn(),
}));

const currentUser = fetchCurrentUser as jest.Mock;
const { push, refresh } = router;

const requestTokens = login as jest.Mock;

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

let queryClient: QueryClient;

const renderProvider = async () => {
	queryClient = createQueryClient();
	render(
		<QueryClientProvider client={queryClient}>
			<AuthProvider>
				<Probe />
			</AuthProvider>
		</QueryClientProvider>,
	);
	await screen.findByText(/^ready:/);
};

const tokens = () => ({
	access: makeToken(aSessionUser()),
	refresh: makeToken({ exp: inOneHour() }),
});

beforeEach(() => {
	localStorage.clear();
	sessionStorage.clear();
	clearCookies();
	(savePreferences as jest.Mock).mockClear();
	requestTokens.mockReset();
	currentUser.mockReset();
	currentUser.mockResolvedValue(aUser());
	push.mockClear();
	refresh.mockClear();
});

describe("login", () => {
	it("stores the session and opens the app", async () => {
		const session = tokens();
		requestTokens.mockResolvedValue(session);
		await renderProvider();

		let message: string | null = "not called";
		await act(async () => {
			message = await auth.login("jane@example.org", "Passw0rd!");
		});

		expect(message).toBeNull();
		expect(requestTokens).toHaveBeenCalledWith("jane@example.org", "Passw0rd!");
		expect(JSON.parse(localStorage.getItem("authTokens") ?? "{}")).toEqual(
			session,
		);
		expect(JSON.parse(localStorage.getItem("user") ?? "{}").flat_id).toBe(2);
		expect(screen.getByText("ready:jane")).toBeInTheDocument();
		expect(push).toHaveBeenCalledWith("/");
	});

	it.each([
		"loginInvalid",
		"tooManyAttempts",
		"loginServerUnreachable",
	] as const)(
		"returns the error key %s of a refused login",
		async (expected) => {
			requestTokens.mockRejectedValue(new AppError(expected));
			await renderProvider();

			let message: string | null = null;
			await act(async () => {
				message = await auth.login("jane@example.org", "wrong");
			});

			expect(message).toBe(expected);
			expect(localStorage.getItem("authTokens")).toBeNull();
			expect(push).not.toHaveBeenCalled();
		},
	);

	it("renders the app in the language and writing style of the account", async () => {
		requestTokens.mockResolvedValue(tokens());
		currentUser.mockResolvedValue(
			aUser({ language: "en", writing_style: "inclusive" }),
		);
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
		requestTokens.mockResolvedValue(tokens());
		currentUser.mockResolvedValue(
			aUser({ language: null, writing_style: null }),
		);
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
		requestTokens.mockResolvedValue(tokens());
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
			JSON.stringify(aSessionUser({ flat_id: null })),
		);
	};

	it("is restored after a reload", async () => {
		store(inOneHour());

		await renderProvider();

		expect(screen.getByText("ready:jane")).toBeInTheDocument();
	});

	it("takes the choices of the account, changed on another device", async () => {
		store(inOneHour());
		currentUser.mockResolvedValue(
			aUser({ language: "en", writing_style: null }),
		);

		await renderProvider();

		await waitFor(() => expect(refresh).toHaveBeenCalled());
		expect(document.cookie).toBe("locale=en");
	});

	it("reads the account once per browser session, not at every reload", async () => {
		store(inOneHour());
		currentUser.mockResolvedValue(
			aUser({ language: "en", writing_style: null }),
		);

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
		currentUser.mockResolvedValue(
			aUser({ language: "en", writing_style: null }),
		);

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
		requestTokens.mockResolvedValue(session);
		await renderProvider();
		await act(async () => {
			await auth.login("jane@example.org", "Passw0rd!");
		});

		act(() => auth.logoutUser());

		expect(logout).toHaveBeenCalledWith(session.refresh);
		expect(localStorage.getItem("authTokens")).toBeNull();
		expect(localStorage.getItem("user")).toBeNull();
		await waitFor(() =>
			expect(screen.getByText("ready:nobody")).toBeInTheDocument(),
		);
		expect(push).toHaveBeenLastCalledWith("/login");
	});

	it("reads the account again at the next login", async () => {
		requestTokens.mockResolvedValue(tokens());
		currentUser.mockResolvedValue(
			aUser({ language: "en", writing_style: null }),
		);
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

	it("forgets everything read for this account", async () => {
		requestTokens.mockResolvedValue(tokens());
		currentUser.mockResolvedValue(aUser());
		await renderProvider();
		await act(async () => {
			await auth.login("jane@example.org", "Passw0rd!");
		});
		queryClient.setQueryData(checklistsQuery(2).queryKey, [aChecklist()]);

		act(() => auth.logoutUser());

		expect(queryClient.getQueryCache().getAll()).toEqual([]);
	});
});

describe("the data shared with the pages", () => {
	const logIn = async () => {
		requestTokens.mockResolvedValue(tokens());
		currentUser.mockResolvedValue(aUser());
		await renderProvider();
		await act(async () => {
			await auth.login("jane@example.org", "Passw0rd!");
		});
	};

	it("gives the account read at login to the profile page", async () => {
		await logIn();

		expect(queryClient.getQueryData(currentUserQuery().queryKey)).toEqual(
			aUser(),
		);
		expect(currentUser).toHaveBeenCalledTimes(1);
	});

	it("does not show an account the data of the one before", async () => {
		await renderProvider();
		queryClient.setQueryData(checklistsQuery(2).queryKey, [aChecklist()]);
		requestTokens.mockResolvedValue(tokens());
		currentUser.mockResolvedValue(aUser());

		await act(async () => {
			await auth.login("jane@example.org", "Passw0rd!");
		});

		expect(
			queryClient.getQueryData(checklistsQuery(2).queryKey),
		).toBeUndefined();
	});

	it("changes the user of the session without calling the API", async () => {
		await logIn();

		act(() => auth.updateUser({ username: "janet", flat_id: 9 }));

		expect(screen.getByText("ready:janet")).toBeInTheDocument();
		expect(JSON.parse(localStorage.getItem("user") ?? "{}")).toMatchObject({
			username: "janet",
			flat_id: 9,
			user_id: 4,
		});
		expect(currentUser).toHaveBeenCalledTimes(1);
	});

	it("reads the account again after joining a flat, however recent it is", async () => {
		await logIn();
		currentUser.mockResolvedValue(aUser({ flat_share_id: 12 }));

		await act(() => auth.refreshUserData());

		expect(currentUser).toHaveBeenCalledTimes(2);
		expect(JSON.parse(localStorage.getItem("user") ?? "{}").flat_id).toBe(12);
	});
});
