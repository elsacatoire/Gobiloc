import { computeBalance, settleUp } from "@/utils/balance";
import { aRepayment, anExpense } from "./fixtures/budget";
import { aFlatmate } from "./fixtures/flat";

const alice = aFlatmate({ id: 1, username: "Alice" });
const bob = aFlatmate({ id: 2, username: "Bob" });
const carol = aFlatmate({ id: 3, username: "Carol" });
const paid = (user: number | null, amount: string) =>
	anExpense({ user, amount });

describe("computeBalance", () => {
	it("shares the total equally between the flatmates", () => {
		const summary = computeBalance(
			[alice, bob, carol],
			[paid(1, "60.00"), paid(1, "30.00")],
			[],
		);

		expect(summary.total).toBe(90);
		expect(summary.average).toBe(30);
		expect(summary.rows.map((row) => row.balance)).toEqual([60, -30, -30]);
	});

	it("keeps cents exact", () => {
		const summary = computeBalance(
			[alice, bob],
			[paid(1, "0.10"), paid(2, "0.20"), paid(1, "1.10"), paid(1, "2.20")],
			[],
		);

		expect(summary.total).toBe(3.6);
		expect(summary.rows[0].paid).toBe(3.4);
	});

	// Like the route users_with_expenses of the API.
	it("counts neither someone who left the flat nor a deleted account", () => {
		const summary = computeBalance(
			[alice, bob],
			[paid(1, "10.00"), paid(9, "500.00"), paid(null, "500.00")],
			[],
		);

		expect(summary.total).toBe(10);
		expect(summary.rows).toHaveLength(2);
	});

	it("keeps the flatmates in the same order, whatever the API sends", () => {
		const summary = computeBalance([carol, alice, bob], [], []);

		expect(summary.rows.map((row) => row.username)).toEqual([
			"Alice",
			"Bob",
			"Carol",
		]);
	});

	it("handles an empty flat", () => {
		expect(computeBalance([], [], [])).toEqual({
			rows: [],
			total: 0,
			average: 0,
		});
	});

	it("gives the cents that cannot be shared to the first flatmates", () => {
		const { rows, average } = computeBalance(
			[alice, bob, carol],
			[paid(3, "0.05")],
			[],
		);

		expect(rows.map((row) => row.balance)).toEqual([-0.02, -0.02, 0.04]);
		expect(average).toBeCloseTo(0.0167, 4);
	});

	it("moves the balances with a repayment, not what was paid", () => {
		const summary = computeBalance(
			[alice, bob],
			[paid(1, "30.00")],
			[aRepayment({ amount: "10.00" })],
		);

		expect(summary.rows.map((row) => row.balance)).toEqual([5, -5]);
		expect(summary.rows.map((row) => row.paid)).toEqual([30, 0]);
		expect(summary.total).toBe(30);
	});

	it.each([
		["left the flat", { payer: 9 }],
		["deleted their account", { receiver: null }],
	])("does not count a repayment with someone who %s", (_case, person) => {
		const { rows } = computeBalance(
			[alice, bob],
			[paid(1, "30.00")],
			[aRepayment(person)],
		);

		expect(rows.map((row) => row.balance)).toEqual([15, -15]);
	});
});

describe("settleUp", () => {
	const settle = (...amounts: [number, string][]) =>
		settleUp(
			computeBalance(
				[alice, bob, carol],
				amounts.map(([user, amount]) => paid(user, amount)),
				[],
			).rows,
		).map(({ from, to, amount }) => ({
			from: from.username,
			to: to.username,
			amount,
		}));

	it("makes those who paid less pay the one who paid more", () => {
		expect(settle([1, "90.00"])).toEqual([
			{ from: "Bob", to: "Alice", amount: 30 },
			{ from: "Carol", to: "Alice", amount: 30 },
		]);
	});

	it("shares what one person owes between those who are owed", () => {
		expect(settle([1, "50.00"], [2, "40.00"])).toEqual([
			{ from: "Carol", to: "Alice", amount: 20 },
			{ from: "Carol", to: "Bob", amount: 10 },
		]);
	});

	it("asks nothing when everyone paid the same", () => {
		expect(settle([1, "10.00"], [2, "10.00"], [3, "10.00"])).toEqual([]);
	});

	// Each case is a total that three or two people cannot share to the cent.
	it.each([
		[
			[alice, bob, carol],
			["100.00", "33.33", "0.01"],
		],
		[
			[alice, bob, carol],
			["0.01", "0.00", "0.01"],
		],
		[
			[alice, bob],
			["0.05", "0.00"],
		],
	])("asks nothing more once everything is repaid", (flatmates, amounts) => {
		const expenses = amounts.map((amount, index) => paid(index + 1, amount));
		const { rows } = computeBalance(flatmates, expenses, []);
		const repayments = settleUp(rows).map(({ from, to, amount }) =>
			aRepayment({
				payer: from.id,
				receiver: to.id,
				amount: amount.toFixed(2),
			}),
		);

		const after = computeBalance(flatmates, expenses, repayments);

		expect(settleUp(rows)).not.toEqual([]);
		expect(after.rows.every((row) => row.balance === 0)).toBe(true);
		expect(settleUp(after.rows)).toEqual([]);
	});

	it("handles an empty flat", () => {
		expect(settleUp([])).toEqual([]);
	});
});
