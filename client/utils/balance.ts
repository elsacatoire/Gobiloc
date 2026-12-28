import type { ExpenseType } from "@/types/ExpenseType";
import type { FlatmateType } from "@/types/FlatType";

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

// What each flatmate paid in one budget, against an equal share of the total.
// Same rule as the route `users_with_expenses` of the API: an expense counts
// when its payer is in the flat today, not when they left or deleted their
// account. Amounts are counted in cents to avoid rounding drift.
export const computeBalance = (
	flatmates: Pick<FlatmateType, "id" | "username">[],
	expenses: Pick<ExpenseType, "user" | "amount">[],
): BalanceSummary => {
	const members = [...flatmates].sort((a, b) => a.id - b.id);
	const cents = members.map((member) =>
		expenses
			.filter((expense) => expense.user === member.id)
			.reduce(
				(sum, expense) => sum + Math.round(Number(expense.amount) * 100),
				0,
			),
	);
	const totalCents = cents.reduce((sum, value) => sum + value, 0);
	const averageCents = members.length ? totalCents / members.length : 0;

	return {
		rows: members.map((member, index) => ({
			id: member.id,
			username: member.username,
			paid: cents[index] / 100,
			balance: (cents[index] - averageCents) / 100,
		})),
		total: totalCents / 100,
		average: averageCents / 100,
	};
};
