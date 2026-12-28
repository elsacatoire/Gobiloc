import { renderWithIntl } from "@/__test__/helpers/render";
import ExpenseList from "@/app/expense/components/ExpenseList";
// __tests__/ExpenseList.test.tsx
import { screen } from "@testing-library/react";
import { anExpense } from "./fixtures/budget";

describe("ExpenseList", () => {
	it("affiche correctement les dépenses", () => {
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

		renderWithIntl(<ExpenseList expenses={expenses} currency="EUR" />);

		// Vérifier que chaque dépense est affichée correctement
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

		renderWithIntl(<ExpenseList expenses={expenses} currency="EUR" />);

		expect(screen.getByText("Ex-colocataire")).toBeInTheDocument();
	});

	it("writes amounts in the currency of the budget and the way of the locale", () => {
		const expenses = [anExpense({ amount: "1300.50" })];

		renderWithIntl(<ExpenseList expenses={expenses} currency="GBP" />, {
			locale: "en",
		});

		expect(screen.getByText("£1,300.50")).toBeInTheDocument();
	});
});
