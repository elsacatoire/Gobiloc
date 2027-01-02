// `ExpenseSerializer`.
export type Expense = {
	description: string;
	budget: number;
	// A decimal number in a string ("12.50").
	amount: string;
	// A date and time in ISO 8601 ("2026-12-24T00:00:00Z").
	date: string;
	// Both null when the account of the payer has been deleted.
	user: number | null;
	id: number;
	username: string | null;
	// The ids of the people who share it, always in the same order; null for each
	// account that has been deleted.
	shared_by: (number | null)[];
};

// The budget is the one of the URL.
export type ExpenseDTO = {
	description: string;
	amount: number;
	// A date and time in ISO 8601.
	date: string;
	// The payer; the logged-in user when left out.
	user?: number;
	// Members of the flat; all of them when left out.
	shared_by?: number[];
};
