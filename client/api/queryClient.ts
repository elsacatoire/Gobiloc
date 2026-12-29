import { QueryClient } from "@tanstack/react-query";

// Data read less than this ago is shown again without a call to the API.
// After that, it is still shown at once, and read again behind it when a page
// opens or when the user comes back to the app.
export const FRESH_FOR_MS = 30_000;

// The memory the pages share: what one page read, the next one shows without
// asking again. It lives in the tab only, nothing is written on the device.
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
