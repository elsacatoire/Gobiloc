// To add a language: docs/i18n.md.
export const locales = ["fr", "en"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "fr";

// Each language is named in itself: the list reads the same in every locale.
export const localeNames: Record<Locale, string> = {
	fr: "Français",
	en: "English",
};

// English is British: the day comes before the month, as in French.
export const formatLocales: Record<Locale, string> = {
	fr: "fr-FR",
	en: "en-GB",
};

export const LOCALE_COOKIE = "locale";

export const isLocale = (value: string): value is Locale =>
	locales.some((locale) => locale === value);

// The choice of the user (cookie), else the first language of the browser that exists here.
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

// "inclusive" is a variant that some languages have (docs/i18n.md).
export const writingStyles = ["standard", "inclusive"] as const;

export type WritingStyle = (typeof writingStyles)[number];

export const defaultWritingStyle: WritingStyle = "standard";

// Each has a folder i18n/messages/<locale>/inclusive/.
export const inclusiveLocales = ["fr"] as const satisfies readonly Locale[];

export type InclusiveLocale = (typeof inclusiveLocales)[number];

export const hasInclusiveVariant = (
	locale: Locale,
): locale is InclusiveLocale =>
	inclusiveLocales.some((value) => value === locale);

export const WRITING_COOKIE = "writing";

export const isWritingStyle = (value: string): value is WritingStyle =>
	writingStyles.some((style) => style === value);

// It does not depend on the language: the choice is kept for a language with no variant.
export const resolveWritingStyle = (
	cookie: string | undefined | null,
): WritingStyle =>
	cookie && isWritingStyle(cookie) ? cookie : defaultWritingStyle;
