import { renderWithIntl } from "@/__test__/helpers/render";
import { createExpense } from "@/api/services/budgetService";
import ExpenseForm from "@/app/expense/components/ExpenseForm";
import { AppError } from "@/i18n/errors";
import { useAuth } from "@/utils/auth/useAuth";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";

jest.mock("@/api/services/budgetService", () => ({
	createExpense: jest.fn(),
}));
jest.mock("@/utils/auth/useAuth", () => ({
	useAuth: jest.fn(),
}));

const createExpenseMock = createExpense as jest.Mock;
const onExpenseAdded = jest.fn();

const fill = (label: string, value: string) =>
	fireEvent.change(screen.getByLabelText(label), { target: { value } });
const fillAll = (amount = "12.50") => {
	fill("Description de la dépense", " Courses ");
	fill("Montant (CHF)", amount);
	fill("Date de la dépense", "2026-12-24");
};
const submit = () =>
	fireEvent.submit(screen.getByRole("button", { name: "Ajouter une dépense" }));

beforeEach(() => {
	(useAuth as jest.Mock).mockReturnValue({ curentUserId: 4 });
	renderWithIntl(
		<ExpenseForm budgetId={9} currency="CHF" onExpenseAdded={onExpenseAdded} />,
	);
});

describe("ExpenseForm", () => {
	it("sends the expense for the logged-in user and empties the form", async () => {
		const saved = { id: 1, description: "Courses" };
		createExpenseMock.mockResolvedValue(saved);

		fillAll();
		submit();

		await waitFor(() => expect(onExpenseAdded).toHaveBeenCalledWith(saved));
		expect(createExpenseMock).toHaveBeenCalledWith(
			{
				description: "Courses",
				amount: 12.5,
				date: new Date("2026-12-24"),
				user: 4,
				budget: 9,
			},
			9,
		);
		expect(screen.getByLabelText("Description de la dépense")).toHaveValue("");
	});

	it.each(["0", "-5", ""])("refuses the amount %p", async (amount) => {
		fillAll(amount);
		submit();

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"un montant positif",
		);
		expect(createExpenseMock).not.toHaveBeenCalled();
	});

	it("shows the error and keeps the fields when the server refuses", async () => {
		createExpenseMock.mockRejectedValue(new AppError("expenseCreateFailed"));

		fillAll();
		submit();

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Erreur lors de l'ajout de la dépense",
		);
		expect(screen.getByLabelText("Montant (CHF)")).toHaveValue(12.5);
		expect(onExpenseAdded).not.toHaveBeenCalled();
	});
});
