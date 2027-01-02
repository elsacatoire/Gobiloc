import type { Budget } from "@/types/budget";
import type { Expense } from "@/types/expense";
import type { Repayment } from "@/types/repayment";

export const anExpense = (overrides: Partial<Expense> = {}): Expense => ({
	id: 1,
	budget: 1,
	description: "Groceries",
	amount: "50.00",
	date: "2024-11-01T00:00:00Z",
	user: 1,
	username: "Alice",
	shared_by: [1, 2],
	...overrides,
});

// From Bob to Alice.
export const aRepayment = (overrides: Partial<Repayment> = {}): Repayment => ({
	id: 1,
	budget: 1,
	payer: 2,
	payer_username: "Bob",
	receiver: 1,
	receiver_username: "Alice",
	amount: "10.00",
	date: "2026-12-10T00:00:00Z",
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
	repayments: [],
	former_flatmates: [],
	...overrides,
});
