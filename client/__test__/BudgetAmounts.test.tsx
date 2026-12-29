import { fetchFlatshare } from "@/api/services/flatService";
import ExpenseSummary from "@/app/expense/components/ExpenseSummary";
import FlatmatesBalance from "@/app/expense/components/FlatmatesBalance";
import { AppError } from "@/i18n/errors";
import { screen, within } from "@testing-library/react";
import { anExpense } from "./fixtures/budget";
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
		renderWithIntl(<FlatmatesBalance expenses={expenses} currency="EUR" />);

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
		renderWithIntl(<FlatmatesBalance expenses={expenses} currency="GBP" />, {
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

	it("shows the error when the balances cannot be loaded", async () => {
		(fetchFlatshare as jest.Mock).mockRejectedValue(
			new AppError("flatFetchFailed"),
		);

		renderWithIntl(<FlatmatesBalance expenses={expenses} currency="EUR" />);

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Impossible de charger la colocation. Réessaie.",
		);
	});

	it("asks nothing while the budget has no expense", () => {
		renderWithIntl(<FlatmatesBalance expenses={[]} currency="EUR" />);

		expect(fetchFlatshare).not.toHaveBeenCalled();
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
	});
});
