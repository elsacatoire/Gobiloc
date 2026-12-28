import { renderWithIntl } from "@/__test__/helpers/render";
import ExpenseList from "@/app/expense/components/ExpenseList";
import { AppError } from "@/i18n/errors";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { anExpense } from "./fixtures/budget";
import { plainSpaces } from "./helpers/spaces";

const onDelete = jest.fn();

describe("ExpenseList", () => {
	it("shows each expense with its payer and its amount", () => {
		const expenses = [
			anExpense({ id: 999 }),
			anExpense({
				id: 1000,
				description: "Utilities",
				amount: "100",
				date: "2024-11-02T00:00:00Z",
				username: "Bob",
				user: 2,
			}),
		];

		renderWithIntl(
			<ExpenseList onDelete={onDelete} expenses={expenses} currency="EUR" />,
		);

		for (const expense of expenses) {
			expect(screen.getByText(expense.description)).toBeInTheDocument();
			expect(screen.getByText(expense.username ?? "")).toBeInTheDocument();
		}
		// Amounts are written the French way, in the currency of the budget.
		expect(screen.getByText("50,00 €")).toBeInTheDocument();
		expect(screen.getByText("100,00 €")).toBeInTheDocument();
	});

	it("names the payer of a deleted account", () => {
		const expenses = [anExpense({ username: null, user: null })];

		renderWithIntl(
			<ExpenseList onDelete={onDelete} expenses={expenses} currency="EUR" />,
		);

		expect(screen.getByText("Ex-colocataire")).toBeInTheDocument();
	});

	it("writes amounts in the currency of the budget and the way of the locale", () => {
		const expenses = [anExpense({ amount: "1300.50" })];

		renderWithIntl(
			<ExpenseList onDelete={onDelete} expenses={expenses} currency="GBP" />,
			{
				locale: "en",
			},
		);

		expect(screen.getByText("£1,300.50")).toBeInTheDocument();
	});

	describe("deleting an expense", () => {
		let confirm: jest.SpyInstance;
		const remove = () =>
			fireEvent.click(
				screen.getByRole("button", { name: "Supprimer la dépense Groceries" }),
			);

		beforeEach(() => {
			confirm = jest.spyOn(window, "confirm").mockReturnValue(true);
			onDelete.mockResolvedValue(undefined);
			renderWithIntl(
				<ExpenseList
					expenses={[anExpense({ id: 9 })]}
					currency="EUR"
					onDelete={onDelete}
				/>,
			);
		});
		afterEach(() => confirm.mockRestore());

		it("asks first, with the name, the amount and the consequence", async () => {
			remove();

			await waitFor(() => expect(onDelete).toHaveBeenCalledWith(9));
			expect(plainSpaces(confirm.mock.calls[0][0])).toBe(
				"Supprimer la dépense « Groceries » de 50,00 € ? Les soldes de toute la colocation vont changer.",
			);
		});

		it("deletes nothing when the answer is no", () => {
			confirm.mockReturnValue(false);

			remove();

			expect(onDelete).not.toHaveBeenCalled();
		});

		it("says why it failed, and lets the user try again", async () => {
			onDelete.mockRejectedValue(new AppError("expenseDeleteFailed"));

			remove();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Impossible de supprimer la dépense. Réessaie.",
			);
			expect(screen.getByRole("button")).toBeEnabled();
		});
	});
});
