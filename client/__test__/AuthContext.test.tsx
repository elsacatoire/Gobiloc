import AuthContext, { AuthProvider } from "@/context/AuthContext";
import apiClient from "@/utils/api";
import { act, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { useContext } from "react";
import { inOneHour, makeToken, oneHourAgo } from "./helpers/token";

const push = jest.fn();

jest.mock("next/navigation", () => ({
	useRouter: () => ({ push }),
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
}));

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
	fetchMock.mockReset();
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
		[401, "Email ou mot de passe incorrect."],
		[429, "Trop de tentatives. Veuillez patienter avant de réessayer."],
	])("returns a message for a %i answer", async (status, expected) => {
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

	it("returns a message when the server does not answer", async () => {
		fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
		await renderProvider();

		let message: string | null = null;
		await act(async () => {
			message = await auth.login("jane@example.org", "Passw0rd!");
		});

		expect(message).toContain("Connexion au serveur impossible");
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

	it("is dropped when its refresh token is expired", async () => {
		store(oneHourAgo());

		await renderProvider();

		expect(screen.getByText("ready:nobody")).toBeInTheDocument();
		expect(localStorage.getItem("authTokens")).toBeNull();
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
});
