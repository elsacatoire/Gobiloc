// The languages of the interface. To add one: add its id here and its folder
// in i18n/messages/ (see docs/i18n.md).
export const locales = ["fr"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "fr";

// The cookie that keeps the language chosen by the user.
export const LOCALE_COOKIE = "locale";

// The locale to use for a stored value: the value when it is a known locale,
// the default one otherwise.
export const resolveLocale = (value: string | undefined | null): Locale =>
	locales.find((locale) => locale === value) ?? defaultLocale;
