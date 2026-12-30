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

// The date of today where the user is, as a date field takes it ("2026-12-24").
export const todayForInput = () => {
	const now = new Date();
	const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
	return local.toISOString().slice(0, 10);
};
