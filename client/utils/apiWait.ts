// The host stops an API that nobody uses, and it needs about a minute to start again: a
// request sent meanwhile gets its answer late, not an error.

export const WAKE_UP_NOTICE_DELAY_MS = 4_000;
// The timeout of the clients.
export const API_TIMEOUT_MS = 90_000;
// So that it can be read.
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

// Returns what to call at the end: `answered` is false for a timeout or a network error.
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

export const isApiWaking = (): boolean => isWaking;
