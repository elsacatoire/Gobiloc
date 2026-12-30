import type { Budget } from "@/types/budget";
import type { Expense } from "@/types/expense";

export const anExpense = (overrides: Partial<Expense> = {}): Expense => ({
	id: 1,
	budget: 1,
	description: "Groceries",
	amount: "50.00",
	date: "2024-11-01T00:00:00Z",
	user: 1,
	username: "Alice",
	...overrides,
});

// The main budget of a flat, in euros, without expense.
export const aBudget = (overrides: Partial<Budget> = {}): Budget => ({
	id: 1,
	name: "Budget",
	flat_share: 2,
	currency: "EUR",
	is_main: true,
	expenses: [],
	...overrides,
});
