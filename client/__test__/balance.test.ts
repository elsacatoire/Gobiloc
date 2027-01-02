import type { Expense } from "@/types/expense";
import { computeBalance, settleUp } from "@/utils/balance";
import { aRepayment, anExpense } from "./fixtures/budget";
import { aFlatmate } from "./fixtures/flat";

const alice = aFlatmate({ id: 1, username: "Alice" });
const bob = aFlatmate({ id: 2, username: "Bob" });
const carol = aFlatmate({ id: 3, username: "Carol" });
const dave = aFlatmate({ id: 4, username: "Dave" });
// Shared by Alice, Bob and Carol, unless the test says otherwise.
const paid = (
	user: number | null,
	amount: string,
	shared_by: Expense["shared_by"] = [1, 2, 3],
) => anExpense({ user, amount, shared_by });
const balances = (...args: Parameters<typeof computeBalance>) =>
	computeBalance(...args).rows.map((row) => row.balance);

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
	it("adds up what the people of the flat paid, not those who left", () => {
		const summary = computeBalance(
			[alice, bob],
			[paid(1, "10.00"), paid(9, "500.00"), paid(null, "500.00")],
			[],
		);

		expect(summary.total).toBe(10);
		expect(summary.rows.map((row) => row.paid)).toEqual([10, 0]);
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
			[paid(1, "30.00", [1, 2])],
			[aRepayment({ amount: "10.00" })],
		);

		expect(summary.rows.map((row) => row.balance)).toEqual([5, -5]);
		expect(summary.rows.map((row) => row.paid)).toEqual([30, 0]);
		expect(summary.total).toBe(30);
	});

	it("counts a repayment for the one who stays, even if the other has left", () => {
		const expenses = [paid(1, "30.00", [1, 2])];

		expect(
			balances([alice, bob], expenses, [aRepayment({ payer: 9 })]),
		).toEqual([5, -15]);
		expect(
			balances([alice, bob], expenses, [aRepayment({ receiver: null })]),
		).toEqual([15, -5]);
	});

	it("gives the cents left once, not once per expense", () => {
		const expenses = Array.from({ length: 30 }, () => paid(1, "1.00"));

		expect(balances([alice, bob, carol], expenses, [])).toEqual([20, -10, -10]);
	});

	it("shares an expense between some of the flatmates only", () => {
		const summary = computeBalance(
			[alice, bob, carol],
			[paid(1, "30.00"), paid(1, "20.00", [2, 3])],
			[],
		);

		expect(summary.rows.map((row) => row.balance)).toEqual([40, -20, -20]);
		// 16.67 each would not explain these balances.
		expect(summary.average).toBeNull();
	});

	// The five cases of docs/design/leaving-a-flat.md: Alice pays 90 for three.
	describe("when someone moves", () => {
		const groceries = paid(1, "90.00");

		it("shares in three while the three are here", () => {
			expect(balances([alice, bob, carol], [groceries], [])).toEqual([
				60, -30, -30,
			]);
		});

		it("asks the same to those who stay when someone repays and leaves", () => {
			const repaid = aRepayment({ payer: 3, receiver: 1, amount: "30.00" });

			expect(balances([alice, bob], [groceries], [repaid])).toEqual([30, -30]);
		});

		it("asks the same to those who stay when someone leaves without paying", () => {
			expect(balances([alice, bob], [groceries], [])).toEqual([60, -30]);
		});

		it("counts what the one who left had paid", () => {
			const { rows } = computeBalance(
				[alice, bob],
				[groceries, paid(3, "60.00")],
				[],
			);

			expect(rows.map((row) => row.balance)).toEqual([40, -50]);
			expect(settleUp(rows)).toEqual([expect.objectContaining({ amount: 40 })]);
		});

		it("keeps those who left and have not settled, after the people of the flat", () => {
			const { rows, total } = computeBalance(
				[bob, dave],
				[groceries, paid(3, "60.00"), paid(2, "10.00", [2, 4])],
				[aRepayment({ payer: 2, receiver: 3, amount: "10.00" })],
				[alice, carol],
			);

			// Carol is owed 10 and got them from Bob: nothing left.
			expect(rows.map((row) => [row.username, row.balance])).toEqual([
				["Bob", -35],
				["Dave", -5],
				["Alice", 40],
			]);
			expect(settleUp(rows).map(({ amount }) => amount)).toEqual([35, 5]);
			expect(total).toBe(100);
		});

		it("counts once someone who is given as here and as gone", () => {
			const { rows } = computeBalance(
				[alice, bob, carol],
				[groceries],
				[],
				[carol],
			);

			expect(rows).toHaveLength(3);
		});

		it("asks nothing to someone who arrives later", () => {
			expect(
				balances(
					[alice, bob, carol, dave],
					[groceries, paid(2, "40.00", [1, 2, 3, 4])],
					[],
				),
			).toEqual([50, 0, -40, -10]);
		});

		it("does not move a cent when an account is deleted", () => {
			const before = balances([alice, bob, carol], [paid(2, "0.05")], []);
			const after = balances([bob, carol], [paid(2, "0.05", [null, 2, 3])], []);

			expect(before).toEqual([-0.02, 0.03, -0.01]);
			expect(after).toEqual([0.03, -0.01]);
		});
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
		const expenses = amounts.map((amount, index) =>
			paid(
				index + 1,
				amount,
				flatmates.map(({ id }) => id),
			),
		);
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
