import { computeBalance } from "@/utils/balance";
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
