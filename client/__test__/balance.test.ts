import { computeBalance } from "@/utils/balance";

const flatmate = (id: number, total: number | string) => ({
	id,
	username: `user-${id}`,
	// The type says number; the API used to send strings.
	total_expenses: total as number,
});

describe("computeBalance", () => {
	it("adds the totals of two payers", () => {
		const summary = computeBalance([flatmate(1, 50), flatmate(2, 30)]);

		expect(summary.total).toBe(80);
		expect(summary.average).toBe(40);
		expect(summary.rows.map((row) => row.balance)).toEqual([10, -10]);
	});

	it("counts a flatmate who paid nothing", () => {
		const summary = computeBalance([
			flatmate(1, 90),
			flatmate(2, 0),
			flatmate(3, 0),
		]);

		expect(summary.total).toBe(90);
		expect(summary.average).toBe(30);
		expect(summary.rows.map((row) => row.balance)).toEqual([60, -30, -30]);
	});

	it("does not concatenate amounts sent as strings", () => {
		const summary = computeBalance([
			flatmate(1, "50.00"),
			flatmate(2, "30.00"),
		]);

		expect(summary.total).toBe(80);
		expect(summary.average).toBe(40);
	});

	it("keeps cents exact", () => {
		const summary = computeBalance([flatmate(1, 0.1), flatmate(2, 0.2)]);

		expect(summary.total).toBe(0.3);
		expect(summary.rows[0].paid).toBe(0.1);
	});

	it("handles an empty flat", () => {
		expect(computeBalance([])).toEqual({ rows: [], total: 0, average: 0 });
	});
});
