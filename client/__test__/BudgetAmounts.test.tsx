import { getFlatmatesBalance } from "@/api/services/budgetService";
import ExpenseSummary from "@/app/expense/components/ExpenseSummary";
import FlatmatesBalance from "@/app/expense/components/FlatmatesBalance";
import { AppError } from "@/i18n/errors";
import type { ExpenseType } from "@/types/ExpenseType";
import { screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { renderWithIntl } from "./helpers/render";
import { plainSpaces } from "./helpers/spaces";

jest.mock("@/api/services/budgetService", () => ({
	getFlatmatesBalance: jest.fn(),
}));

const expense = (id: number, amount: string): ExpenseType => ({
	id,
	amount,
	description: `Expense ${id}`,
	date: new Date("2026-12-24"),
	username: "Alice",
	budget: 1,
	user: 1,
});
const expenses = [expense(1, "1000.00"), expense(2, "234.50")];

// The texts of the cells of a row, with plain spaces.
const cells = (row: HTMLElement) =>
	within(row)
		.getAllByRole("cell")
		.map((cell) => plainSpaces(cell.textContent ?? ""));

describe("ExpenseSummary", () => {
	it("writes the total the French way", () => {
		const { container } = renderWithIntl(
			<ExpenseSummary expenses={expenses} currency="EUR" />,
		);

		expect(plainSpaces(container.textContent ?? "")).toBe(
			"Total des dépenses : 1 234,50 €",
		);
	});

	it("writes the total the English way, in the currency of the budget", () => {
		const { container } = renderWithIntl(
			<ExpenseSummary expenses={expenses} currency="USD" />,
			{ locale: "en" },
		);

		expect(plainSpaces(container.textContent ?? "")).toBe(
			"Total expenses: US$1,234.50",
		);
	});
});

describe("FlatmatesBalance", () => {
	beforeEach(() => {
		(getFlatmatesBalance as jest.Mock).mockResolvedValue([
			{ id: 1, username: "Alice", total_expenses: 1234.5 },
			{ id: 2, username: "Bob", total_expenses: 0 },
		]);
	});

	it("writes what each flatmate paid and is owed the French way", async () => {
		renderWithIntl(
			<FlatmatesBalance budgetId={1} expenses={expenses} currency="EUR" />,
		);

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
		renderWithIntl(
			<FlatmatesBalance budgetId={1} expenses={expenses} currency="GBP" />,
			{
				locale: "en",
			},
		);

		const alice = (await screen.findByText("Alice")).closest("tr");
		const bob = screen.getByText("Bob").closest("tr");

		expect(cells(alice as HTMLElement)).toEqual([
			"Alice",
			"£1,234.50",
			"£617.25",
		]);
		expect(cells(bob as HTMLElement)).toEqual(["Bob", "£0.00", "-£617.25"]);
	});

	it("shows the error when the balances cannot be loaded", async () => {
		(getFlatmatesBalance as jest.Mock).mockRejectedValue(
			new AppError("balanceFetchFailed"),
		);

		renderWithIntl(
			<FlatmatesBalance budgetId={3} expenses={expenses} currency="EUR" />,
		);

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Impossible de charger les soldes. Réessaie.",
		);
	});

	it("asks nothing while the budget has no expense", () => {
		renderWithIntl(
			<FlatmatesBalance budgetId={3} expenses={[]} currency="EUR" />,
		);

		expect(getFlatmatesBalance).not.toHaveBeenCalled();
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
	});
});
