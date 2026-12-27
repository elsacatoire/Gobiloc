import { renderWithIntl } from "@/__test__/helpers/render";
import ExpenseList from "@/app/expense/components/ExpenseList";
import type { ExpenseType } from "@/types/ExpenseType";
// __tests__/ExpenseList.test.tsx
import { screen } from "@testing-library/react";
import "@testing-library/jest-dom";

describe("ExpenseList", () => {
	it("affiche correctement les dépenses", () => {
		const expenses: ExpenseType[] = [
			{
				description: "Groceries",
				amount: "50.00",
				date: new Date("2024-11-01"),
				username: "Alice",
				budget: 1,
				user: 1,
				id: 999,
			},
			{
				description: "Utilities",
				amount: "100",
				date: new Date("2024-11-02"),
				username: "Bob",
				budget: 2,
				user: 2,
				id: 1000,
			},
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
		const expenses: ExpenseType[] = [
			{
				description: "Rent",
				amount: "300.00",
				date: new Date("2024-11-01"),
				username: null,
				budget: 1,
				user: null,
				id: 1,
			},
		];

		renderWithIntl(<ExpenseList expenses={expenses} currency="EUR" />);

		expect(screen.getByText("Ancien colocataire")).toBeInTheDocument();
	});

	it("writes amounts in the currency of the budget and the way of the locale", () => {
		const expenses: ExpenseType[] = [
			{
				description: "Rent",
				amount: "1300.50",
				date: new Date("2024-11-01"),
				username: "Alice",
				budget: 1,
				user: 1,
				id: 1,
			},
		];

		renderWithIntl(<ExpenseList expenses={expenses} currency="GBP" />, {
			locale: "en",
		});

		expect(screen.getByText("£1,300.50")).toBeInTheDocument();
	});
});
