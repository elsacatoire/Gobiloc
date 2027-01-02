import type { Expense } from "@/types/expense";
import type { Flatmate } from "@/types/flat";
import type { Repayment } from "@/types/repayment";

type Member = Pick<Flatmate, "id" | "username">;

export type BalanceRow = Member & {
	paid: number;
	// Positive: the flatmate is owed money.
	balance: number;
};

export type BalanceSummary = {
	rows: BalanceRow[];
	total: number;
	// Null when it would not explain the balances: an expense that not everyone shares.
	average: number | null;
};

const toCents = (amount: string) => Math.round(Number(amount) * 100);

const sum = (values: number[]) =>
	values.reduce((total, value) => total + value, 0);

// Who shares the expenses, and how much in all. Those shared by the same people are
// added up first: the cents that cannot be shared are then given once, not once per expense.
const groupBySharers = (expenses: Pick<Expense, "amount" | "shared_by">[]) => {
	const groups = new Map<
		string,
		{ sharers: Expense["shared_by"]; cents: number }
	>();
	for (const { amount, shared_by } of expenses) {
		const key = JSON.stringify(shared_by);
		const cents = (groups.get(key)?.cents ?? 0) + toCents(amount);
		groups.set(key, { sharers: shared_by, cents });
	}
	return [...groups.values()];
};

// Counted in cents. Each one owes a part of the expenses they share, whoever has come or
// left since. The rows are the people of the flat, then those who left and have not settled.
export const computeBalance = (
	flatmates: Member[],
	expenses: Pick<Expense, "user" | "amount" | "shared_by">[],
	repayments: Pick<Repayment, "payer" | "receiver" | "amount">[],
	formerFlatmates: Member[] = [],
): BalanceSummary => {
	const members = [...flatmates].sort((a, b) => a.id - b.id);
	const isMember = (id: number | null) =>
		members.some((member) => member.id === id);
	const people = [
		...members,
		...formerFlatmates.filter(({ id }) => !isMember(id)),
	];
	const paid = people.map(({ id }) =>
		sum(
			expenses
				.filter((expense) => expense.user === id)
				.map((expense) => toCents(expense.amount)),
		),
	);
	const repaid = people.map(({ id }) =>
		sum(
			repayments.map(
				({ payer, receiver, amount }) =>
					toCents(amount) * (Number(payer === id) - Number(receiver === id)),
			),
		),
	);
	const groups = groupBySharers(expenses);
	const owed = people.map(({ id }) =>
		sum(
			groups.map(({ sharers, cents }) => {
				const index = sharers.indexOf(id);
				if (index < 0) return 0;
				// A total that cannot be shared equally: the first ones pay one more cent, so
				// that the balances add up to zero.
				const centsLeft = cents % sharers.length;
				return (cents - centsLeft) / sharers.length + Number(index < centsLeft);
			}),
		),
	);
	const rows = people
		.map(({ id, username }, index) => ({
			id,
			username,
			paid: paid[index] / 100,
			balance: (paid[index] + repaid[index] - owed[index]) / 100,
		}))
		.filter(({ id, balance }) => isMember(id) || balance !== 0);
	const total = sum(rows.map((row) => Math.round(row.paid * 100)));
	const isSharedByAll = expenses.every(
		({ user, shared_by }) =>
			isMember(user) &&
			shared_by.length === members.length &&
			shared_by.every(isMember),
	);

	return {
		rows,
		total: total / 100,
		average: isSharedByAll ? total / Math.max(members.length, 1) / 100 : null,
	};
};

export type Transfer = {
	from: Member;
	to: Member;
	amount: number;
};

// The one who owes most pays the one who is owed most, and so on.
export const settleUp = (rows: BalanceRow[]): Transfer[] => {
	const inCents = rows.map(({ id, username, balance }) => ({
		member: { id, username },
		cents: Math.round(balance * 100),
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
			from: owing[0].member,
			to: owed[0].member,
			amount: cents / 100,
		});
		owed[0].cents -= cents;
		owing[0].cents -= cents;
		if (owed[0].cents === 0) owed.shift();
		if (owing[0].cents === 0) owing.shift();
	}
	return transfers;
};
