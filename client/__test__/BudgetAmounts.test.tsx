import { fetchFlatshare } from "@/api/services/flatService";
import ExpenseSummary from "@/app/budget/components/ExpenseSummary";
import FlatmatesBalance from "@/app/budget/components/FlatmatesBalance";
import { AppError } from "@/i18n/errors";
import type { Budget } from "@/types/budget";
import type { Expense } from "@/types/expense";
import type { Currency } from "@/utils/currency";
import { screen, within } from "@testing-library/react";
import { aBudget, aRepayment, anExpense } from "./fixtures/budget";
import { aFlat, aFlatmate } from "./fixtures/flat";
import { renderWithIntl } from "./helpers/render";
import { plainSpaces } from "./helpers/spaces";

jest.mock("@/api/services/flatService", () => ({
	fetchFlatshare: jest.fn(),
}));

const expense = (id: number, amount: string) =>
	anExpense({ id, amount, description: `Expense ${id}` });
const expenses = [expense(1, "1000.00"), expense(2, "234.50")];

// The texts of the cells of a row, with plain spaces.
const cells = (row: HTMLElement) =>
	within(row)
		.getAllByRole("cell")
		.map((cell) => plainSpaces(cell.textContent ?? ""));

describe("ExpenseSummary", () => {
	it("writes the total the French way", () => {
		renderWithIntl(<ExpenseSummary expenses={expenses} currency="EUR" />);

		expect(plainSpaces(screen.getByRole("paragraph").textContent ?? "")).toBe(
			"Total des dépenses : 1 234,50 €",
		);
	});

	it("writes the total the English way, in the currency of the budget", () => {
		renderWithIntl(<ExpenseSummary expenses={expenses} currency="USD" />, {
			locale: "en",
		});

		expect(plainSpaces(screen.getByRole("paragraph").textContent ?? "")).toBe(
			"Total expenses: US$1,234.50",
		);
	});

	it("gives the total of each month, the latest first", () => {
		renderWithIntl(
			<ExpenseSummary
				expenses={[
					anExpense({ id: 1, amount: "10.10", date: "2026-11-15T12:00:00Z" }),
					anExpense({ id: 2, amount: "20.20", date: "2026-12-02T12:00:00Z" }),
					anExpense({ id: 3, amount: "0.10", date: "2026-11-20T12:00:00Z" }),
				]}
				currency="EUR"
			/>,
		);

		expect(
			screen
				.getAllByRole("listitem", { hidden: true })
				.map((item) => plainSpaces(item.textContent ?? "")),
		).toEqual(["décembre 2026 : 20,20 €", "novembre 2026 : 10,20 €"]);
	});
});

describe("FlatmatesBalance", () => {
	const balances = (paid: Expense[], currency: Currency) => (
		<FlatmatesBalance
			budget={aBudget({ expenses: paid, currency })}
			onRepaymentAdded={jest.fn()}
		/>
	);

	beforeEach(() => {
		(fetchFlatshare as jest.Mock).mockResolvedValue(
			aFlat({
				users: [
					aFlatmate({ id: 1, username: "Alice" }),
					aFlatmate({ id: 2, username: "Bob" }),
				],
			}),
		);
	});

	it("writes what each flatmate paid and is owed the French way", async () => {
		renderWithIntl(balances(expenses, "EUR"));

		const alice = (await screen.findByText("Alice")).closest("tr");
		const bob = screen.getByText("Bob").closest("tr");
		const total = screen.getByText("Total").closest("tr");

		expect(cells(alice as HTMLElement)).toEqual([
			"Alice",
			"1 234,50 €",
			"617,25 €",
		]);
		expect(cells(bob as HTMLElement)).toEqual(["Bob", "0,00 €", "-617,25 €"]);
		expect(cells(total as HTMLElement)).toEqual([
			"Total",
			"1 234,50 €",
			"Moy. : 617,25 €",
		]);
	});

	it("writes them the English way, in the currency of the budget", async () => {
		renderWithIntl(balances(expenses, "GBP"), {
			locale: "en",
		});

		const alice = (await screen.findByText("Alice")).closest("tr");
		const bob = screen.getByText("Bob").closest("tr");

		expect(cells(alice as HTMLElement)).toEqual([
			"Alice",
			"£1,234.50",
			"£617.25",
		]);
		expect(cells(bob as HTMLElement)).toEqual(["Bob", "£0.00", "-£617.25"]);
	});

	it("says who owes how much to whom", async () => {
		renderWithIntl(balances(expenses, "EUR"));

		const list = await screen.findByRole("region", {
			name: "Pour équilibrer les comptes",
		});
		expect(
			plainSpaces(within(list).getByRole("listitem").textContent ?? ""),
		).toContain("Bob doit 617,25 € à Alice");
	});

	it("says so when nobody owes anything", async () => {
		renderWithIntl(
			balances(
				[
					anExpense({ id: 1, amount: "20.00", user: 1 }),
					anExpense({ id: 2, amount: "20.00", user: 2 }),
				],
				"EUR",
			),
		);

		expect(await screen.findByText("Personne ne doit rien.")).toBeVisible();
	});

	describe("with people who are no longer in the flat", () => {
		// Alice paid 80 for the four of them.
		const shared = anExpense({ amount: "80.00", shared_by: [1, 2, 8, 9] });
		const show = async (budget: Partial<Budget>) => {
			renderWithIntl(
				<FlatmatesBalance
					budget={aBudget({ expenses: [shared], ...budget })}
					onRepaymentAdded={jest.fn()}
				/>,
			);
			await screen.findByText("Bob");
			return plainSpaces(
				screen.getByRole("region", { name: "Pour équilibrer les comptes" })
					.textContent ?? "",
			);
		};

		it("keeps what they owe, with their name, and hides the average", async () => {
			const text = await show({
				former_flatmates: [
					{ id: 8, username: "Carol" },
					{ id: 9, username: null },
				],
			});

			expect(text).toContain("Carol (ex-colocataire) doit 20,00 € à Alice");
			expect(text).toContain("Ex-colocataire doit 20,00 € à Alice");
			expect(screen.queryByText(/^Moy/)).toBeNull();
		});

		it("does not mix up two deleted accounts", async () => {
			const text = await show({
				former_flatmates: [
					{ id: 8, username: null },
					{ id: 9, username: null },
				],
			});

			expect(text).toContain("Ex-colocataire 1 doit 20,00 € à Alice");
			expect(text).toContain("Ex-colocataire 2 doit 20,00 € à Alice");
		});

		it("takes them out once they have settled", async () => {
			await show({
				former_flatmates: [
					{ id: 8, username: "Carol" },
					{ id: 9, username: "Dave" },
				],
				repayments: [aRepayment({ payer: 8, receiver: 1, amount: "20.00" })],
			});

			expect(screen.queryByText(/^Carol/)).toBeNull();
			expect(screen.getByText("Dave (ex-colocataire)")).toBeVisible();
		});
	});

	it("shows the error when the balances cannot be loaded", async () => {
		(fetchFlatshare as jest.Mock).mockRejectedValue(
			new AppError("flatFetchFailed"),
		);

		renderWithIntl(balances(expenses, "EUR"));

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Impossible de charger la colocation. Réessaie.",
		);
	});

	it("asks nothing while the budget has no expense", () => {
		renderWithIntl(balances([], "EUR"));

		expect(fetchFlatshare).not.toHaveBeenCalled();
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
	});
});
