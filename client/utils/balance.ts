import type { Expense } from "@/types/expense";
import type { Flatmate } from "@/types/flat";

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

// An expense counts when its payer is in the flat today, like in the route
// `users_with_expenses`. Amounts are counted in cents to avoid rounding drift.
export const computeBalance = (
	flatmates: Pick<Flatmate, "id" | "username">[],
	expenses: Pick<Expense, "user" | "amount">[],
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

export type Transfer = {
	from: string;
	to: string;
	amount: number;
};

// The one who owes most pays the one who is owed most, and so on. A cent may be left over.
export const settleUp = (rows: BalanceRow[]): Transfer[] => {
	const inCents = rows.map((row) => ({
		name: row.username,
		// Rounded away from zero on both sides, like the balances on the page.
		cents: Math.sign(row.balance) * Math.round(Math.abs(row.balance) * 100),
	}));
	const byAmount = (a: { cents: number }, b: { cents: number }) =>
		b.cents - a.cents;
	const owed = inCents.filter((row) => row.cents > 0).sort(byAmount);
	const owing = inCents
		.filter((row) => row.cents < 0)
		.map((row) => ({ ...row, cents: -row.cents }))
		.sort(byAmount);

	const transfers: Transfer[] = [];
	while (owed.length > 0 && owing.length > 0) {
		const cents = Math.min(owed[0].cents, owing[0].cents);
		transfers.push({
			from: owing[0].name,
			to: owed[0].name,
			amount: cents / 100,
		});
		owed[0].cents -= cents;
		owing[0].cents -= cents;
		if (owed[0].cents === 0) owed.shift();
		if (owing[0].cents === 0) owing.shift();
	}
	return transfers;
};
