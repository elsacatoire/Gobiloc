import { computeBalance, settleUp } from "@/utils/balance";
import { anExpense } from "./fixtures/budget";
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
		);

		expect(summary.total).toBe(90);
		expect(summary.average).toBe(30);
		expect(summary.rows.map((row) => row.balance)).toEqual([60, -30, -30]);
	});

	it("keeps cents exact", () => {
		const summary = computeBalance(
			[alice, bob],
			[paid(1, "0.10"), paid(2, "0.20"), paid(1, "1.10"), paid(1, "2.20")],
		);

		expect(summary.total).toBe(3.6);
		expect(summary.rows[0].paid).toBe(3.4);
	});

	// Like the route users_with_expenses of the API.
	it("counts neither someone who left the flat nor a deleted account", () => {
		const summary = computeBalance(
			[alice, bob],
			[paid(1, "10.00"), paid(9, "500.00"), paid(null, "500.00")],
		);

		expect(summary.total).toBe(10);
		expect(summary.rows).toHaveLength(2);
	});

	it("keeps the flatmates in the same order, whatever the API sends", () => {
		const summary = computeBalance([carol, alice, bob], []);

		expect(summary.rows.map((row) => row.username)).toEqual([
			"Alice",
			"Bob",
			"Carol",
		]);
	});

	it("handles an empty flat", () => {
		expect(computeBalance([], [])).toEqual({ rows: [], total: 0, average: 0 });
	});
});

describe("settleUp", () => {
	const settle = (...amounts: [number, string][]) =>
		settleUp(
			computeBalance(
				[alice, bob, carol],
				amounts.map(([user, amount]) => paid(user, amount)),
			).rows,
		);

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

	it("asks the amount the page shows as the balance, on a half cent", () => {
		const { rows } = computeBalance([alice, bob], [paid(1, "0.05")]);

		expect(rows[1].balance).toBe(-0.025);
		expect(settleUp(rows)).toEqual([
			{ from: "Bob", to: "Alice", amount: 0.03 },
		]);
	});

	it("asks nothing when everyone paid the same", () => {
		expect(settle([1, "10.00"], [2, "10.00"], [3, "10.00"])).toEqual([]);
	});

	it("brings every balance to zero, give or take a cent", () => {
		const rows = computeBalance(
			[alice, bob, carol],
			[paid(1, "100.00"), paid(2, "33.33"), paid(3, "0.01")],
		).rows;
		const left = new Map(rows.map((row) => [row.username, row.balance]));
		for (const { from, to, amount } of settleUp(rows)) {
			left.set(from, (left.get(from) ?? 0) + amount);
			left.set(to, (left.get(to) ?? 0) - amount);
		}

		for (const balance of left.values()) {
			expect(Math.abs(balance)).toBeLessThan(0.02);
		}
	});

	it("handles an empty flat", () => {
		expect(settleUp([])).toEqual([]);
	});
});
