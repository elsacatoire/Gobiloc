import { type Locale, formatLocales } from "@/i18n/config";

// The currencies a budget can be in: ISO 4217 codes, the same list as
// CURRENCIES in server/api/currencies.py (a test compares the two). The
// currencies of Europe that have two decimals, then the US and Canadian dollars.
export const currencies = [
	"EUR",
	"GBP",
	"CHF",
	"SEK",
	"NOK",
	"DKK",
	"PLN",
	"CZK",
	"HUF",
	"RON",
	"USD",
	"CAD",
] as const;

export type Currency = (typeof currencies)[number];

// The currency the API gives to a budget created without one.
export const defaultCurrency: Currency = "EUR";

// An amount of money as the reader writes it: the currency of the budget, in
// the conventions of the display locale ("1 000,00 €" in French, "€1,000.00"
// in English). Every amount shown in the interface goes through here. The API
// sends amounts as numbers or as numeric strings ("30.00").
export const formatAmount = (
	amount: number | string,
	currency: string,
	locale: Locale,
): string =>
	new Intl.NumberFormat(formatLocales[locale], {
		style: "currency",
		currency,
	}).format(Number(amount));

// The name of a currency in the display locale ("euro", "US Dollar"), or its
// code when the browser does not know it.
export const currencyName = (currency: string, locale: Locale): string =>
	new Intl.DisplayNames(formatLocales[locale], { type: "currency" }).of(
		currency,
	) ?? currency;
