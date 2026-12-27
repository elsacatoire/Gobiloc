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

const readCookie = (name: string): string | undefined =>
	document.cookie
		.split("; ")
		.find((entry) => entry.startsWith(`${name}=`))
		?.slice(name.length + 1);

const writeCookie = (name: string, value: string) => {
	document.cookie = `${name}=${value}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
};

// The cookies the server layout reads to render the pages (app/layout.tsx).
export const writeLocaleCookie = (locale: Locale) =>
	writeCookie(LOCALE_COOKIE, locale);

export const writeWritingStyleCookie = (writingStyle: WritingStyle) =>
	writeCookie(WRITING_COOKIE, writingStyle);

// Copies the choices of the account to the cookies, so that a user finds
// their language and writing style on every device. A choice the account does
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
