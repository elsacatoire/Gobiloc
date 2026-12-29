import type { ExpenseType } from "@/types/ExpenseType";

export type MonthTotal = {
	// The first day of the month, in the time of the browser, like the dates of
	// the list of expenses.
	month: Date;
	total: number;
};

// The total of each month that has an expense, the latest first. Amounts are
// counted in cents to avoid rounding drift.
export const totalByMonth = (
	expenses: Pick<ExpenseType, "date" | "amount">[],
): MonthTotal[] => {
	const cents = new Map<number, number>();
	for (const expense of expenses) {
		const date = new Date(expense.date);
		const month = new Date(date.getFullYear(), date.getMonth()).getTime();
		const amount = Math.round(Number(expense.amount) * 100);
		cents.set(month, (cents.get(month) ?? 0) + amount);
	}
	return [...cents]
		.sort(([a], [b]) => b - a)
		.map(([month, total]) => ({ month: new Date(month), total: total / 100 }));
};
