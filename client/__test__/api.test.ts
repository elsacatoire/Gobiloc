import apiClient, { apiFlatClient } from "@/utils/api";
import { clearSession } from "@/utils/auth/authUtils";
import axios, {
	AxiosError,
	type AxiosResponse,
	type InternalAxiosRequestConfig,
} from "axios";

jest.mock("@/utils/auth/authUtils", () => ({
	...jest.requireActual("@/utils/auth/authUtils"),
	clearSession: jest.fn(),
}));

const ok = (config: InternalAxiosRequestConfig, data: unknown = {}) =>
	Promise.resolve({
		data,
		status: 200,
		statusText: "OK",
		headers: {},
		config,
	} as AxiosResponse);

const unauthorized = (config: InternalAxiosRequestConfig) =>
	Promise.reject(
		new AxiosError("Unauthorized", "ERR_BAD_REQUEST", config, null, {
			data: {},
			status: 401,
			statusText: "Unauthorized",
			headers: {},
			config,
		} as AxiosResponse),
	);

const adapter = jest.fn();
const refreshCall = jest.spyOn(axios, "post");

const storeTokens = (access: string, refresh: string) =>
	localStorage.setItem("authTokens", JSON.stringify({ access, refresh }));

beforeEach(() => {
	localStorage.clear();
	adapter.mockReset();
	refreshCall.mockReset();
	apiClient.defaults.adapter = adapter;
	apiFlatClient.defaults.adapter = adapter;
});

describe("request", () => {
	it("sends the access token", async () => {
		storeTokens("access-1", "refresh-1");
		adapter.mockImplementation(ok);

		await apiClient.get("/user/");

		const sent = adapter.mock.calls[0][0];
		expect(sent.headers.Authorization).toBe("Bearer access-1");
		expect(sent.baseURL).toBe("http://localhost:8000/api/v1");
	});

	it("targets the flat of the stored user", async () => {
		localStorage.setItem("user", JSON.stringify({ flat_id: 2 }));
		adapter.mockImplementation(ok);

		await apiFlatClient.get("/todo/");

		expect(adapter.mock.calls[0][0].baseURL).toBe(
			"http://localhost:8000/api/v1/flat/2",
		);
	});

	it("follows the flat when the user changes", async () => {
		adapter.mockImplementation(ok);
		localStorage.setItem("user", JSON.stringify({ flat_id: 2 }));
		await apiFlatClient.get("/todo/");
		localStorage.setItem("user", JSON.stringify({ flat_id: 5 }));
		await apiFlatClient.get("/todo/");

		expect(adapter.mock.calls[1][0].baseURL).toBe(
			"http://localhost:8000/api/v1/flat/5",
		);
	});

	it("refuses a flat route when the user has no flat", async () => {
		localStorage.setItem("user", JSON.stringify({ flat_id: null }));

		// The error carries the key of its message, not a text.
		await expect(apiFlatClient.get("/todo/")).rejects.toMatchObject({
			key: "noFlat",
		});
		expect(adapter).not.toHaveBeenCalled();
	});
});

describe("expired access token", () => {
	it("refreshes once, stores the new tokens and sends the request again", async () => {
		storeTokens("old-access", "refresh-1");
		adapter
			.mockImplementationOnce(unauthorized)
			.mockImplementationOnce((config) => ok(config, { name: "Rue Malbec" }));
		refreshCall.mockResolvedValue({
			data: { access: "new-access", refresh: "refresh-2" },
		});

		const response = await apiClient.get("/flat/");

		expect(response.data).toEqual({ name: "Rue Malbec" });
		expect(refreshCall).toHaveBeenCalledTimes(1);
		expect(refreshCall).toHaveBeenCalledWith(
			"http://localhost:8000/api/v1/token/refresh/",
			{ refresh: "refresh-1" },
		);
		expect(adapter.mock.calls[1][0].headers.Authorization).toBe(
			"Bearer new-access",
		);
		expect(JSON.parse(localStorage.getItem("authTokens") ?? "{}")).toEqual({
			access: "new-access",
			refresh: "refresh-2",
		});
	});

	it("shares one refresh between requests that fail together", async () => {
		storeTokens("old-access", "refresh-1");
		adapter.mockImplementation((config) =>
			config.headers.Authorization === "Bearer new-access"
				? ok(config)
				: unauthorized(config),
		);
		refreshCall.mockResolvedValue({
			data: { access: "new-access", refresh: "refresh-2" },
		});

		await Promise.all([
			apiClient.get("/user/"),
			apiClient.get("/flat/"),
			apiClient.get("/user/"),
		]);

		expect(refreshCall).toHaveBeenCalledTimes(1);
	});

	it("ends the session when the refresh token is refused", async () => {
		storeTokens("old-access", "expired-refresh");
		adapter.mockImplementation(unauthorized);
		refreshCall.mockRejectedValue(new Error("refresh refused"));

		await expect(apiClient.get("/user/")).rejects.toThrow("refresh refused");

		expect(clearSession).toHaveBeenCalledTimes(1);
		expect(adapter).toHaveBeenCalledTimes(1);
	});

	it("ends the session without a refresh token", async () => {
		adapter.mockImplementation(unauthorized);

		await expect(apiClient.get("/user/")).rejects.toBeInstanceOf(AxiosError);

		expect(refreshCall).not.toHaveBeenCalled();
		expect(clearSession).toHaveBeenCalledTimes(1);
	});

	it("does not refresh twice for the same request", async () => {
		storeTokens("old-access", "refresh-1");
		adapter.mockImplementation(unauthorized);
		refreshCall.mockResolvedValue({
			data: { access: "new-access", refresh: "refresh-2" },
		});

		await expect(apiClient.get("/user/")).rejects.toBeInstanceOf(AxiosError);

		expect(refreshCall).toHaveBeenCalledTimes(1);
		expect(adapter).toHaveBeenCalledTimes(2);
	});
});

describe("other errors", () => {
	it("does not refresh when the server is unreachable", async () => {
		storeTokens("access-1", "refresh-1");
		adapter.mockImplementation((config) =>
			Promise.reject(new AxiosError("Network Error", "ERR_NETWORK", config)),
		);

		await expect(apiClient.get("/user/")).rejects.toThrow("Network Error");

		expect(refreshCall).not.toHaveBeenCalled();
		expect(clearSession).not.toHaveBeenCalled();
	});
});
