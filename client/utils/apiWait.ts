// The wait for the API. The host stops the API when nobody uses the app, and
// it needs about a minute to start again: a request sent meanwhile gets its
// answer late, not an error. This module is the one place that knows a
// request is slow. The API clients (utils/api.ts) tell it when a request
// starts and ends; WakeUpNotice shows what it says.

// A request with no answer after this delay shows the notice.
export const WAKE_UP_NOTICE_DELAY_MS = 4_000;
// A request with no answer after this delay fails: the timeout of the clients.
export const API_TIMEOUT_MS = 90_000;
// Once shown, the notice stays at least this long, so it can be read. It sits
// above the page and never holds it back.
export const WAKE_UP_NOTICE_MIN_DISPLAY_MS = 2_000;

type Listener = () => void;

const listeners = new Set<Listener>();
let slowRequests = 0;
let isWaking = false;
let shownAt = 0;
let hideTimer: ReturnType<typeof setTimeout> | undefined;

const setWaking = (value: boolean) => {
	if (isWaking === value) return;
	isWaking = value;
	if (value) shownAt = Date.now();
	for (const listener of listeners) listener();
};

const show = () => {
	clearTimeout(hideTimer);
	setWaking(true);
};

const hide = (immediately: boolean) => {
	clearTimeout(hideTimer);
	const rest = shownAt + WAKE_UP_NOTICE_MIN_DISPLAY_MS - Date.now();
	if (immediately || rest <= 0) {
		setWaking(false);
		return;
	}
	hideTimer = setTimeout(() => setWaking(false), rest);
};

// Called when a request is sent. Returns the function to call once when it
// ends: `answered` is false when the API gave no answer (timeout, network),
// so the notice leaves at once and the error takes its place.
export const trackRequest = (): ((answered: boolean) => void) => {
	let isSlow = false;
	let isDone = false;
	const timer = setTimeout(() => {
		isSlow = true;
		slowRequests += 1;
		show();
	}, WAKE_UP_NOTICE_DELAY_MS);

	return (answered) => {
		if (isDone) return;
		isDone = true;
		clearTimeout(timer);
		if (!isSlow) return;
		slowRequests -= 1;
		if (slowRequests === 0) hide(!answered);
	};
};

// For useSyncExternalStore.
export const subscribeToApiWait = (listener: Listener): (() => void) => {
	listeners.add(listener);
	return () => listeners.delete(listener);
};

// True while the notice is to be shown.
export const isApiWaking = (): boolean => isWaking;
