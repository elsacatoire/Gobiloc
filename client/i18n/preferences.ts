import {
	LOCALE_COOKIE,
	type Locale,
	WRITING_COOKIE,
	type WritingStyle,
	isLocale,
	isWritingStyle,
} from "./config";

// As the account keeps them. Null: the user has not chosen yet.
export type AccountPreferences = {
	language?: string | null;
	writing_style?: string | null;
};

const ONE_YEAR = 60 * 60 * 24 * 365;

// In sessionStorage: the account is read again once the tab is closed.
const READ_FLAG = "accountPreferencesRead";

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

// Lax: sent when a link brings the user here, so that the first page is in the right
// language. Not HttpOnly: the browser writes it, and it holds no secret.
export const preferenceCookie = (
	name: string,
	value: string,
	secure: boolean,
): string =>
	`${name}=${value}; path=/; max-age=${ONE_YEAR}; samesite=lax${secure ? "; secure" : ""}`;

export const writeCookie = (name: string, value: string) => {
	document.cookie = preferenceCookie(
		name,
		value,
		window.location.protocol === "https:",
	);
};

export const writeLocaleCookie = (locale: Locale) =>
	writeCookie(LOCALE_COOKIE, locale);

export const writeWritingStyleCookie = (writingStyle: WritingStyle) =>
	writeCookie(WRITING_COOKIE, writingStyle);

// Copies the choices of the account to the cookies. A choice the account does not have
// leaves its cookie alone. True when a cookie changed.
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
