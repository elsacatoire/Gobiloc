import { QueryClient } from "@tanstack/react-query";

// Older data is still shown at once, and read again behind it.
export const FRESH_FOR_MS = 30_000;

export const createQueryClient = () =>
	new QueryClient({
		defaultOptions: {
			queries: {
				staleTime: FRESH_FOR_MS,
				// A slow API is handled in utils/apiWait.ts: a call is never repeated.
				retry: false,
				// Without a network the call fails and says so, instead of waiting.
				networkMode: "always",
				refetchOnReconnect: true,
			},
		},
	});
