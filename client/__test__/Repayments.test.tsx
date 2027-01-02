import { answerConfirm } from "@/__test__/helpers/confirm";
import {
	createRepayment,
	deleteRepayment,
	fetchFlatBudgets,
} from "@/api/services/budgetService";
import { fetchFlatshare } from "@/api/services/flatService";
import BudgetPage from "@/app/budget/page";
import { AppError } from "@/i18n/errors";
import type { Budget } from "@/types/budget";
import {
	act,
	fireEvent,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { aBudget, aRepayment, anExpense } from "./fixtures/budget";
import { aFlat, aFlatmate } from "./fixtures/flat";
import { logIn } from "./helpers/auth";
import { renderWithIntl } from "./helpers/render";
import { plainSpaces } from "./helpers/spaces";

jest.mock("@/utils/auth/withAuth", () => ({
	__esModule: true,
	default: (Component: React.ComponentType) => Component,
}));
jest.mock(
	"@/utils/auth/useAuth",
	() => jest.requireActual("./helpers/auth").useAuthModule,
);
jest.mock("@/api/services/budgetService", () => ({
	fetchFlatBudgets: jest.fn(),
	createRepayment: jest.fn(),
	deleteRepayment: jest.fn(),
}));
jest.mock("@/api/services/flatService", () => ({
	fetchFlatshare: jest.fn(),
}));

const create = createRepayment as jest.Mock;
const remove = deleteRepayment as jest.Mock;

const text = () => plainSpaces(document.body.textContent ?? "");

// Alice paid 30 euros for the two of them: Bob owes her 15.
const open = async (budget: Partial<Budget> = {}) => {
	(fetchFlatBudgets as jest.Mock).mockResolvedValue([
		aBudget({ expenses: [anExpense({ amount: "30.00" })], ...budget }),
	]);
	renderWithIntl(<BudgetPage />);
	await screen.findByText("Pour équilibrer les comptes");
};

const markAsPaid = () =>
	fireEvent.click(screen.getByRole("button", { name: /^Marquer comme payé/ }));
const save = async (amount?: string) => {
	const dialog = within(screen.getByRole("dialog"));
	if (amount !== undefined) {
		fireEvent.change(dialog.getByLabelText("Montant (EUR)"), {
			target: { value: amount },
		});
	}
	await act(async () =>
		fireEvent.click(dialog.getByRole("button", { name: "Enregistrer" })),
	);
};

beforeEach(() => {
	jest.resetAllMocks();
	jest.useFakeTimers({
		now: new Date("2026-12-24T12:00:00Z"),
		doNotFake: ["setTimeout", "setInterval", "queueMicrotask", "nextTick"],
	});
	logIn({ user_id: 1 });
	(fetchFlatshare as jest.Mock).mockResolvedValue(
		aFlat({
			users: [
				aFlatmate({ id: 1, username: "Alice" }),
				aFlatmate({ id: 2, username: "Bob" }),
			],
		}),
	);
});
afterEach(() => jest.useRealTimers());

describe("the repayments of a budget", () => {
	it("records what is owed: the line goes, the total stays", async () => {
		create.mockResolvedValue(aRepayment({ amount: "15.00" }));
		await open();
		expect(text()).toContain("Bob doit 15,00 € à Alice");

		markAsPaid();
		await save();

		expect(create).toHaveBeenCalledWith(
			{ payer: 2, receiver: 1, amount: 15, date: "2026-12-24T00:00:00.000Z" },
			1,
		);
		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
		expect(await screen.findByText("Personne ne doit rien.")).toBeVisible();
		expect(text()).toContain("Bob a remboursé 15,00 € à Alice");
		expect(text()).toContain("Total des dépenses : 30,00 €");
	});

	it("shows what is left after a part", async () => {
		create.mockResolvedValue(aRepayment({ amount: "5.00" }));
		await open();

		markAsPaid();
		await save("5");

		expect(create.mock.calls[0][0].amount).toBe(5);
		await waitFor(() => expect(text()).toContain("Bob doit 10,00 € à Alice"));
	});

	it.each(["0", "-5", ""])("refuses the amount %p", async (amount) => {
		await open();

		markAsPaid();
		await save(amount);

		expect(screen.getByRole("alert")).toHaveTextContent(
			"Indique un montant positif et une date.",
		);
		expect(create).not.toHaveBeenCalled();
	});

	it("keeps the dialog open, with the reason, when the API refuses", async () => {
		create.mockRejectedValue(new AppError("payerNotInFlat"));
		await open();

		markAsPaid();
		await save();

		expect(within(screen.getByRole("dialog")).getByRole("alert")).toBeVisible();
	});

	it("deletes a repayment after a question: it is owed again", async () => {
		remove.mockResolvedValue(undefined);
		await open({ repayments: [aRepayment({ id: 7, amount: "15.00" })] });
		expect(text()).toContain("Personne ne doit rien.");

		fireEvent.click(
			screen.getByRole("button", { name: /^Supprimer le remboursement/ }),
		);
		const asked = await answerConfirm("Supprimer");

		expect(plainSpaces(asked)).toBe(
			"Supprimer le remboursement de 15,00 €, de Bob à Alice ? Les soldes de toute la colocation vont changer.",
		);
		expect(remove).toHaveBeenCalledWith(1, 7);
		await waitFor(() => expect(text()).toContain("Bob doit 15,00 € à Alice"));
		expect(screen.queryByText("Remboursements")).not.toBeInTheDocument();
	});

	it("names someone who left, the same in the three lists", async () => {
		await open({
			expenses: [
				anExpense({
					amount: "30.00",
					user: 9,
					username: "Carol",
					shared_by: [1, 2, 9],
				}),
			],
			repayments: [
				aRepayment({
					payer: 1,
					payer_username: "Alice",
					receiver: 9,
					receiver_username: "Carol",
					amount: "10.00",
				}),
			],
			former_flatmates: [{ id: 9, username: "Carol" }],
		});

		expect(text()).toContain("Bob doit 10,00 € à Carol (ex-colocataire)");
		expect(text()).toContain(
			"Alice a remboursé 10,00 € à Carol (ex-colocataire)",
		);
		// The balance, and the list of expenses built for phones and for computers.
		expect(screen.getAllByText("Carol (ex-colocataire)")).toHaveLength(3);
	});

	it("names someone whose account is deleted a former flatmate", async () => {
		await open({
			repayments: [aRepayment({ payer: null, payer_username: null })],
		});

		expect(text()).toContain("Ex-colocataire a remboursé 10,00 € à Alice");
	});

	it("keeps an additional budget that only has repayments", async () => {
		await open({ is_main: false, expenses: [], repayments: [aRepayment()] });

		expect(text()).toContain("Ce budget contient des remboursements");
		expect(
			screen.queryByRole("button", { name: "Supprimer ce budget" }),
		).not.toBeInTheDocument();
		expect(screen.queryByLabelText("Devise du budget")).not.toBeInTheDocument();
	});
});
