import type { FlatmateBalanceType } from "@/types/BudgetType";

export type BalanceRow = {
	id: number;
	username: string;
	paid: number;
	// Positive: the flatmate paid more than the average and is owed money.
	balance: number;
};

export type BalanceSummary = {
	rows: BalanceRow[];
	total: number;
	average: number;
};

// What each flatmate paid, against an equal share of the total. Amounts are
// counted in cents to avoid rounding drift. The API sends numbers; a numeric
// string is accepted too.
export const computeBalance = (
	flatmates: FlatmateBalanceType[],
): BalanceSummary => {
	const cents = flatmates.map((flatmate) => {
		const value = Math.round(Number(flatmate.total_expenses) * 100);
		return Number.isFinite(value) ? value : 0;
	});
	const totalCents = cents.reduce((sum, value) => sum + value, 0);
	const averageCents = flatmates.length ? totalCents / flatmates.length : 0;

	return {
		rows: flatmates.map((flatmate, index) => ({
			id: flatmate.id,
			username: flatmate.username,
			paid: cents[index] / 100,
			balance: (cents[index] - averageCents) / 100,
		})),
		total: totalCents / 100,
		average: averageCents / 100,
	};
};
