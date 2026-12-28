import {
	LOCALE_COOKIE,
	type Locale,
	WRITING_COOKIE,
	type WritingStyle,
	isLocale,
	isWritingStyle,
} from "./config";

// The two choices of the interface, as the account keeps them (the user
// route of the API). Null or missing: the user has not chosen yet.
export type AccountPreferences = {
	language?: string | null;
	writing_style?: string | null;
};

const ONE_YEAR = 60 * 60 * 24 * 365;

// Set in sessionStorage once the choices of the account have been read: the
// account is then not asked again until the tab is closed or the user logs out.
const READ_FLAG = "accountPreferencesRead";

// True when this browser session already read the choices of the account.
export const accountPreferencesWereRead = (): boolean => {
	try {
		return sessionStorage.getItem(READ_FLAG) === "1";
	} catch {
		return false;
	}
};

export const markAccountPreferencesRead = () => {
	try {
		sessionStorage.setItem(READ_FLAG, "1");
	} catch {
		// No sessionStorage: the account is read again at the next load.
	}
};

// At logout: the next login reads the account again.
export const forgetAccountPreferencesRead = () => {
	try {
		sessionStorage.removeItem(READ_FLAG);
	} catch {
		// Nothing to forget.
	}
};

const readCookie = (name: string): string | undefined =>
	document.cookie
		.split("; ")
		.find((entry) => entry.startsWith(`${name}=`))
		?.slice(name.length + 1);

// A cookie of the interface, as document.cookie takes it. SameSite=Lax: the
// cookie is not sent with requests made from another site, but it is when a
// link brings the user here, so the first page is in the right language. On an
// HTTPS page it is marked Secure, so it never travels in clear text. It
// cannot be HttpOnly: the browser writes it, and it holds no secret.
export const preferenceCookie = (
	name: string,
	value: string,
	secure: boolean,
): string =>
	`${name}=${value}; path=/; max-age=${ONE_YEAR}; samesite=lax${secure ? "; secure" : ""}`;

const writeCookie = (name: string, value: string) => {
	document.cookie = preferenceCookie(
		name,
		value,
		window.location.protocol === "https:",
	);
};

// The cookies the server layout reads to render the pages (app/layout.tsx).
export const writeLocaleCookie = (locale: Locale) =>
	writeCookie(LOCALE_COOKIE, locale);

export const writeWritingStyleCookie = (writingStyle: WritingStyle) =>
	writeCookie(WRITING_COOKIE, writingStyle);

// For a logged-in user the account is the source of truth and the cookies are
// its copy, which the server needs to render the pages. Copies the choices of
// the account to the cookies, so that a user finds their language and writing
// style on every device. A choice the account does
// not have (null) or that this client does not know leaves its cookie alone:
// the browser keeps deciding. Returns true when a cookie changed, which means
// the page must be asked again to be rendered in the saved choices.
export const applyAccountPreferences = (
	account: AccountPreferences,
): boolean => {
	let changed = false;
	const { language, writing_style: writingStyle } = account;

	if (
		language &&
		isLocale(language) &&
		readCookie(LOCALE_COOKIE) !== language
	) {
		writeLocaleCookie(language);
		changed = true;
	}
	if (
		writingStyle &&
		isWritingStyle(writingStyle) &&
		readCookie(WRITING_COOKIE) !== writingStyle
	) {
		writeWritingStyleCookie(writingStyle);
		changed = true;
	}
	return changed;
};
