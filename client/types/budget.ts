import type { Currency } from "@/utils/currency";
import type { Expense } from "./expense";
import type { Repayment } from "./repayment";

// Someone who has left the flat and has an amount in the budget.
export type FormerFlatmate = {
	id: number;
	// Null when the account has been deleted.
	username: string | null;
};

export type Budget = {
	id: number;
	expenses: Expense[];
	repayments: Repayment[];
	former_flatmates: FormerFlatmate[];
	name: string;
	flat_share: number;
	// ISO 4217 code: the currency of every amount of the budget.
	currency: Currency;
	// The main budget of the flat (its first one) cannot be deleted.
	is_main: boolean;
};
