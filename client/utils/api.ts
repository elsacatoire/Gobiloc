import { AppError } from "@/i18n/errors";
import axios, {
	type AxiosError,
	type AxiosInstance,
	type InternalAxiosRequestConfig,
} from "axios";
import {
	clearSession,
	getAuthToken,
	getRefreshToken,
	saveTokens,
} from "./auth/authUtils";

// The address of the API server comes from the environment (see .env.example).
const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
export const API_URL = `${API_ORIGIN}/api/v1`;

type RetriableRequest = InternalAxiosRequestConfig & { _retry?: boolean };

// The flat of the logged-in user, read when a request is sent: it changes when
// the user logs in or joins a flat.
const getFlatId = (): number | null => {
	if (typeof window === "undefined") return null;
	try {
		const user = JSON.parse(localStorage.getItem("user") ?? "null");
		return user?.flat_id ?? null;
	} catch {
		return null;
	}
};

// One refresh at a time: requests that fail together wait for the same answer.
let refreshing: Promise<string> | null = null;

const refreshAccessToken = (): Promise<string> => {
	if (!refreshing) {
		refreshing = axios
			.post(`${API_URL}/token/refresh/`, { refresh: getRefreshToken() })
			.then((response) => {
				saveTokens(response.data.access, response.data.refresh);
				return response.data.access as string;
			})
			.finally(() => {
				refreshing = null;
			});
	}
	return refreshing;
};

const createClient = (flatScoped: boolean): AxiosInstance => {
	const client = axios.create({ baseURL: API_URL });

	client.interceptors.request.use((config) => {
		if (!API_ORIGIN) {
			throw new Error("NEXT_PUBLIC_API_URL is not set.");
		}
		if (flatScoped) {
			const flatId = getFlatId();
			if (flatId === null) {
				throw new AppError("noFlat");
			}
			config.baseURL = `${API_URL}/flat/${flatId}`;
		}
		const token = getAuthToken();
		if (token) {
			config.headers.Authorization = `Bearer ${token}`;
		}
		return config;
	});

	client.interceptors.response.use(
		(response) => response,
		async (error: AxiosError) => {
			const request = error.config as RetriableRequest | undefined;
			// No response: the server is unreachable. Nothing to refresh.
			if (!error.response || !request) return Promise.reject(error);

			if (error.response.status !== 401 || request._retry) {
				return Promise.reject(error);
			}
			request._retry = true;

			if (!getRefreshToken()) {
				clearSession();
				return Promise.reject(error);
			}
			try {
				const accessToken = await refreshAccessToken();
				request.headers.Authorization = `Bearer ${accessToken}`;
				return client(request);
			} catch (refreshError) {
				// The refresh token is expired or revoked: back to the login page.
				clearSession();
				return Promise.reject(refreshError);
			}
		},
	);

	return client;
};

// Routes outside a flat: /user/, /token/, /accept-invite/, /flat/.
const apiClient = createClient(false);
// Routes of the user's flat: paths are relative to /flat/<id>.
export const apiFlatClient = createClient(true);

export default apiClient;
