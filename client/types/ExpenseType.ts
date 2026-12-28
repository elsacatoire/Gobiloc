// An expense as the API sends it (`ExpenseSerializer`).
export type ExpenseType = {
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
};

// What the API accepts to create an expense. The budget is the one of the URL.
export type ExpenseDTO = {
	description: string;
	amount: number;
	// A date and time in ISO 8601.
	date: string;
	// The payer; the logged-in user when left out.
	user?: number;
};
