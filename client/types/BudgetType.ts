import type { Currency } from "@/utils/currency";
import type { ExpenseType } from "./ExpenseType";

export type BudgetType = {
	id: number;
	expenses: ExpenseType[];
	name: string;
	flat_share: number;
	// ISO 4217 code: the currency of every amount of the budget.
	currency: Currency;
	// The main budget of the flat (its first one) cannot be deleted.
	is_main: boolean;
};

export type FlatmateBalanceType = {
	id: number;
	username: string;
	total_expenses: number;
};
