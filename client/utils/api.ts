import { AppError } from "@/i18n/errors";
import type { AuthTokens } from "@/types/token";
import axios, {
	type AxiosError,
	type AxiosInstance,
	type InternalAxiosRequestConfig,
} from "axios";
import { API_TIMEOUT_MS, trackRequest } from "./apiWait";
import {
	clearSession,
	getAuthToken,
	getFlatId,
	getRefreshToken,
	saveTokens,
} from "./auth/session";

const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
export const API_URL = `${API_ORIGIN}/api/v1`;

type RetriableRequest = InternalAxiosRequestConfig & { _retry?: boolean };
type TrackedRequest = InternalAxiosRequestConfig & {
	_endWait?: (answered: boolean) => void;
};

// One refresh at a time: requests that fail together wait for the same answer.
let refreshing: Promise<string> | null = null;

const refreshAccessToken = (): Promise<string> => {
	if (!refreshing) {
		refreshing = axios
			.post<AuthTokens>(`${API_URL}/token/refresh/`, {
				refresh: getRefreshToken(),
			})
			.then(({ data }) => {
				saveTokens(data.access, data.refresh);
				return data.access;
			})
			.finally(() => {
				refreshing = null;
			});
	}
	return refreshing;
};

// Each request is tracked, so that the app can say that the API is starting
// (utils/apiWait.ts). An interceptor added later runs before this one on a request.
const createWaitingClient = (): AxiosInstance => {
	const client = axios.create({ baseURL: API_URL, timeout: API_TIMEOUT_MS });

	client.interceptors.request.use((config: TrackedRequest) => {
		config._endWait = trackRequest();
		return config;
	});
	client.interceptors.response.use(
		(response) => {
			(response.config as TrackedRequest)._endWait?.(true);
			return response;
		},
		(error: AxiosError) => {
			(error.config as TrackedRequest | undefined)?._endWait?.(
				Boolean(error.response),
			);
			return Promise.reject(error);
		},
	);

	return client;
};

const createClient = (flatScoped: boolean): AxiosInstance => {
	const client = createWaitingClient();

	client.interceptors.request.use((config) => {
		if (!API_ORIGIN) {
			throw new Error("NEXT_PUBLIC_API_URL is not set.");
		}
		if (flatScoped) {
			// The flat changes when the user logs in or joins one.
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
			if (!error.response || !request) throw error;

			if (error.response.status !== 401 || request._retry) {
				throw error;
			}
			request._retry = true;

			if (!getRefreshToken()) {
				clearSession();
				throw error;
			}
			try {
				const accessToken = await refreshAccessToken();
				request.headers.Authorization = `Bearer ${accessToken}`;
				return client(request);
			} catch (refreshError) {
				clearSession();
				throw refreshError;
			}
		},
	);

	return client;
};

// /token/: its 401 is an answer to show, not an expired session.
export const apiPublicClient = createWaitingClient();

// Routes outside a flat: /user/, /token/, /accept-invite/, /flat/.
const apiClient = createClient(false);
// Routes of the user's flat: paths are relative to /flat/<id>.
export const apiFlatClient = createClient(true);

export default apiClient;
