export type ExpenseType = {
	description: string;
	budget: number;
	amount: string;
	date: Date;
	// Both null when the account of the payer has been deleted.
	user: number | null;
	id: number;
	username: string | null;
};

export type ExpenseDTO = {
	budget: number;
	description: string;
	amount: number;
	date: Date;
	user: number;
};
