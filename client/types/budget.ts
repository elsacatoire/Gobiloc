import type { Currency } from "@/utils/currency";
import type { Expense } from "./expense";
import type { Repayment } from "./repayment";

export type Budget = {
	id: number;
	expenses: Expense[];
	repayments: Repayment[];
	name: string;
	flat_share: number;
	// ISO 4217 code: the currency of every amount of the budget.
	currency: Currency;
	// The main budget of the flat (its first one) cannot be deleted.
	is_main: boolean;
};
