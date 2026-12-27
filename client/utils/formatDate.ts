import { type Locale, formatLocales } from "@/i18n/config";

// A short date in the conventions of the locale; the year is left out when it
// is the current one.
export function formatDate(dateString: string, locale: Locale) {
	const date = new Date(dateString);
	const sameYear = date.getFullYear() === new Date().getFullYear();

	return new Intl.DateTimeFormat(formatLocales[locale], {
		day: "2-digit",
		month: "2-digit",
		...(sameYear ? {} : { year: "numeric" }),
	}).format(date);
}
