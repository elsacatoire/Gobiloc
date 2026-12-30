import { renderWithIntl } from "@/__test__/helpers/render";
import { createExpense } from "@/api/services/budgetService";
import ExpenseForm from "@/app/expense/components/ExpenseForm";
import { AppError } from "@/i18n/errors";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { anExpense } from "./fixtures/budget";
import { logIn } from "./helpers/auth";

jest.mock("@/api/services/budgetService", () => ({
	createExpense: jest.fn(),
}));
jest.mock(
	"@/utils/auth/useAuth",
	() => jest.requireActual("./helpers/auth").useAuthModule,
);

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
	logIn({ user_id: 4 });
	renderWithIntl(
		<ExpenseForm budgetId={9} currency="CHF" onExpenseAdded={onExpenseAdded} />,
	);
});

describe("ExpenseForm", () => {
	it("sends the expense for the logged-in user and empties the form", async () => {
		const saved = anExpense({ description: "Courses" });
		createExpenseMock.mockResolvedValue(saved);

		fillAll();
		submit();

		await waitFor(() => expect(onExpenseAdded).toHaveBeenCalledWith(saved));
		expect(createExpenseMock).toHaveBeenCalledWith(
			{
				description: "Courses",
				amount: 12.5,
				date: "2026-12-24T00:00:00.000Z",
				user: 4,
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
			"Impossible d’ajouter la dépense",
		);
		expect(screen.getByLabelText("Montant (CHF)")).toHaveValue(12.5);
		expect(onExpenseAdded).not.toHaveBeenCalled();
	});

	it("adds one expense when the button is pressed twice", async () => {
		let answer: (value?: unknown) => void = () => {};
		createExpenseMock.mockReturnValue(
			new Promise((resolve) => {
				answer = resolve;
			}),
		);
		const button = screen.getByRole("button", { name: "Ajouter une dépense" });

		fillAll();
		fireEvent.click(button);
		fireEvent.click(button);
		submit();

		expect(createExpenseMock).toHaveBeenCalledTimes(1);
		expect(button).toBeDisabled();

		answer(anExpense());
		// The next expense can be added.
		await waitFor(() => expect(button).toBeEnabled());
	});

	it("can be sent again after an error", async () => {
		createExpenseMock.mockRejectedValue(new AppError("expenseCreateFailed"));

		fillAll();
		submit();

		await screen.findByRole("alert");
		expect(
			screen.getByRole("button", { name: "Ajouter une dépense" }),
		).toBeEnabled();
	});
});
