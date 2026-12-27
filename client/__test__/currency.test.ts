import { readFileSync } from "node:fs";
import path from "node:path";
import {
	currencies,
	currencyName,
	defaultCurrency,
	formatAmount,
} from "@/utils/currency";
import { plainSpaces } from "./helpers/spaces";

describe("formatAmount", () => {
	it("writes an amount the French way", () => {
		expect(plainSpaces(formatAmount(1000, "EUR", "fr"))).toBe("1 000,00 €");
	});

	it("writes an amount the English way", () => {
		expect(plainSpaces(formatAmount(1000, "EUR", "en"))).toBe("€1,000.00");
	});

	it("takes the numeric strings of the API", () => {
		expect(plainSpaces(formatAmount("30.00", "EUR", "fr"))).toBe("30,00 €");
		expect(plainSpaces(formatAmount("12.5", "EUR", "en"))).toBe("€12.50");
	});

	it("uses the currency of the budget", () => {
		expect(plainSpaces(formatAmount(1234.5, "GBP", "en"))).toBe("£1,234.50");
		expect(plainSpaces(formatAmount(1234.5, "CHF", "fr"))).toBe("1 234,50 CHF");
		expect(plainSpaces(formatAmount(1234.5, "USD", "fr"))).toBe("1 234,50 $US");
	});

	it("keeps the sign of what a flatmate owes", () => {
		expect(plainSpaces(formatAmount(-15, "EUR", "fr"))).toBe("-15,00 €");
		expect(plainSpaces(formatAmount(-15, "EUR", "en"))).toBe("-€15.00");
	});
});

describe("currencyName", () => {
	it("names a currency in the language of the reader", () => {
		expect(currencyName("CHF", "fr")).toBe("franc suisse");
		expect(currencyName("CHF", "en")).toBe("Swiss Franc");
	});
});

describe("the supported currencies", () => {
	// The one list is CURRENCIES in server/api/currencies.py: the API refuses
	// any other code, and a code missing here could not be chosen.
	it("are the ones of the API", () => {
		const file = path.join(__dirname, "../../server/api/currencies.py");
		const tuple = /^CURRENCIES = \(([^)]*)\)/m.exec(readFileSync(file, "utf8"));
		const apiCurrencies = tuple?.[1].match(/[A-Z]{3}/g);

		expect(apiCurrencies).toEqual([...currencies]);
	});

	it("hold the default one", () => {
		expect(currencies).toContain(defaultCurrency);
	});
});
