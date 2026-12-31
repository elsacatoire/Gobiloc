// `RepaymentSerializer`: what a flatmate gave back to another.
export type Repayment = {
	id: number;
	budget: number;
	// Both null when the account of the person has been deleted.
	payer: number | null;
	payer_username: string | null;
	receiver: number | null;
	receiver_username: string | null;
	// A decimal number in a string ("12.50").
	amount: string;
	// A date and time in ISO 8601 ("2026-12-24T00:00:00Z").
	date: string;
};

// The budget is the one of the URL.
export type RepaymentDTO = {
	payer: number;
	receiver: number;
	amount: number;
	// A date and time in ISO 8601.
	date: string;
};
