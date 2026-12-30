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
	average: number;
};

const toCents = (amount: string) => Math.round(Number(amount) * 100);

const sum = (values: number[]) =>
	values.reduce((total, value) => total + value, 0);

// Counted in cents. Only the people who are in the flat today count: an expense
// by its payer, like in the route `users_with_expenses`, a repayment by both.
export const computeBalance = (
	flatmates: Member[],
	expenses: Pick<Expense, "user" | "amount">[],
	repayments: Pick<Repayment, "payer" | "receiver" | "amount">[],
): BalanceSummary => {
	const members = [...flatmates].sort((a, b) => a.id - b.id);
	const isMember = (id: number | null) =>
		members.some((member) => member.id === id);
	const counted = repayments.filter(
		({ payer, receiver }) => isMember(payer) && isMember(receiver),
	);
	const paid = members.map(({ id }) =>
		sum(
			expenses
				.filter((expense) => expense.user === id)
				.map((expense) => toCents(expense.amount)),
		),
	);
	const repaid = members.map(({ id }) =>
		sum(
			counted.map(
				({ payer, receiver, amount }) =>
					toCents(amount) * (Number(payer === id) - Number(receiver === id)),
			),
		),
	);
	const total = sum(paid);
	// A total that cannot be shared equally: the first flatmates pay one more cent, so
	// that the balances add up to zero.
	const share = Math.floor(total / members.length);
	const centsLeft = total - share * members.length;

	return {
		rows: members.map(({ id, username }, index) => ({
			id,
			username,
			paid: paid[index] / 100,
			balance:
				(paid[index] + repaid[index] - share - Number(index < centsLeft)) / 100,
		})),
		total: total / 100,
		average: members.length ? total / members.length / 100 : 0,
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
