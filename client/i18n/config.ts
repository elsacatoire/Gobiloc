// The languages of the interface. To add one: add its id here, its name in
// localeNames, its formatLocales entry, and its folder in i18n/messages/
// (see docs/i18n.md).
export const locales = ["fr", "en"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "fr";

// Each language is named in itself: the list reads the same in every locale.
export const localeNames: Record<Locale, string> = {
	fr: "Français",
	en: "English",
};

// The regional conventions for dates and numbers. English is British: the
// day comes before the month, as in French.
export const formatLocales: Record<Locale, string> = {
	fr: "fr-FR",
	en: "en-GB",
};

// The cookie that keeps the language chosen by the user.
export const LOCALE_COOKIE = "locale";

const isLocale = (value: string): value is Locale =>
	locales.some((locale) => locale === value);

// The locale to use: the one the user chose (cookie) when it is known, else
// the first language of the browser (Accept-Language) that exists here, else
// the default one.
export const resolveLocale = (
	cookie: string | undefined | null,
	acceptLanguage?: string | null,
): Locale => {
	if (cookie && isLocale(cookie)) {
		return cookie;
	}

	const preferred = (acceptLanguage ?? "")
		.split(",")
		.map((part) => {
			const [tag, quality] = part.trim().split(";q=");
			return {
				// "en-US" counts as "en".
				language: tag.split("-")[0].toLowerCase(),
				quality: quality === undefined ? 1 : Number(quality) || 0,
			};
		})
		.sort((a, b) => b.quality - a.quality);

	for (const { language, quality } of preferred) {
		if (quality > 0 && isLocale(language)) {
			return language;
		}
	}
	return defaultLocale;
};
