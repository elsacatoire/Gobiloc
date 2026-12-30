import { answerConfirm } from "@/__test__/helpers/confirm";
import {
	createBudget,
	createExpense,
	deleteBudget,
	deleteExpense,
	fetchFlatBudgets,
	renameBudget,
} from "@/api/services/budgetService";
import { fetchFlatshare } from "@/api/services/flatService";
import BudgetPage from "@/app/budget/page";
import { AppError } from "@/i18n/errors";
import {
	act,
	fireEvent,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { aBudget, anExpense } from "./fixtures/budget";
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
	createBudget: jest.fn(),
	deleteBudget: jest.fn(),
	createExpense: jest.fn(),
	deleteExpense: jest.fn(),
	renameBudget: jest.fn(),
	updateBudgetCurrency: jest.fn(),
}));

jest.mock("@/api/services/flatService", () => ({
	fetchFlatshare: jest.fn(),
}));

const fetchBudgets = fetchFlatBudgets as jest.Mock;
const fetchFlat = fetchFlatshare as jest.Mock;
const create = createBudget as jest.Mock;
const remove = deleteBudget as jest.Mock;
const addExpense = createExpense as jest.Mock;
const removeExpense = deleteExpense as jest.Mock;

const expense = (id: number, budget: number, amount: string) =>
	anExpense({ id, budget, amount, description: `Expense ${id}`, user: 7 });

const main = aBudget({
	name: "Budget commun",
	expenses: [expense(11, 1, "30.00")],
});
const trip = aBudget({
	id: 2,
	name: "Vacances",
	currency: "SEK",
	is_main: false,
	expenses: [expense(21, 2, "900.00"), expense(22, 2, "100.00")],
});

// The amount paid by all, in the balance.
const balanceTotal = () => {
	const row = screen.getByText("Total").closest("tr") as HTMLElement;
	return plainSpaces(within(row).getAllByRole("cell")[1].textContent ?? "");
};

const picker = () => screen.findByLabelText("Budget affiché");
const text = () => plainSpaces(document.body.textContent ?? "");

beforeEach(() => {
	jest.resetAllMocks();
	logIn({ user_id: 7 });
	fetchBudgets.mockResolvedValue([main, trip]);
	fetchFlat.mockResolvedValue(
		aFlat({ users: [aFlatmate({ id: 7 }), aFlatmate({ id: 8 })] }),
	);
});

afterEach(async () => {
	// Let the balance that is still loading settle before the test ends.
	await act(async () => {});
});

describe("the budget page", () => {
	it("shows the main budget first, with its own total and balance", async () => {
		renderWithIntl(<BudgetPage />);

		expect(await picker()).toHaveValue("1");
		expect(text()).toContain("Total des dépenses : 30,00 €");
		await waitFor(() => expect(balanceTotal()).toBe("30,00 €"));
		expect(screen.queryByText("Expense 21")).not.toBeInTheDocument();
	});

	it("switches to another budget: its expenses, its currency, its balance", async () => {
		renderWithIntl(<BudgetPage />);

		fireEvent.change(await picker(), { target: { value: "2" } });

		expect(screen.getAllByText("Expense 21").length).toBeGreaterThan(0);
		expect(screen.queryByText("Expense 11")).not.toBeInTheDocument();
		// 900 + 100 kronor: the 30 euros of the main budget are not added.
		expect(text()).toContain("Total des dépenses : 1 000,00 SEK");
		expect(text()).not.toContain("1 030");
		await waitFor(() => expect(balanceTotal()).toBe("1 000,00 SEK"));
		expect(screen.getByLabelText("Montant (SEK)")).toBeVisible();
	});

	it("adds an expense to the budget that is shown only", async () => {
		addExpense.mockResolvedValue(expense(23, 2, "50.00"));
		renderWithIntl(<BudgetPage />);
		fireEvent.change(await picker(), { target: { value: "2" } });
		// The balance of the budget now shown has loaded.
		await act(async () => {});

		fireEvent.change(screen.getByLabelText("Description de la dépense"), {
			target: { value: "Ferry" },
		});
		fireEvent.change(screen.getByLabelText("Montant (SEK)"), {
			target: { value: "50" },
		});
		fireEvent.change(screen.getByLabelText("Date de la dépense"), {
			target: { value: "2026-12-24" },
		});
		await act(async () => {
			fireEvent.click(
				screen.getByRole("button", { name: "Ajouter une dépense" }),
			);
		});

		await waitFor(() =>
			expect(text()).toContain("Total des dépenses : 1 050,00 SEK"),
		);
		expect(addExpense.mock.calls[0][1]).toBe(2);
		// The balance follows, without another call to the API.
		expect(balanceTotal()).toBe("1 050,00 SEK");
		expect(fetchBudgets).toHaveBeenCalledTimes(1);
		expect(fetchFlat).toHaveBeenCalledTimes(1);

		fireEvent.change(await picker(), { target: { value: "1" } });
		await act(async () => {});
		expect(text()).toContain("Total des dépenses : 30,00 €");
	});

	// The page holds the list twice, for phones and for computers.
	const deleteButton = (name: string) =>
		screen.getAllByRole("button", { name: `Supprimer la dépense ${name}` })[0];

	it("deletes an expense: the total and the balance follow, without reading again", async () => {
		removeExpense.mockResolvedValue(undefined);
		renderWithIntl(<BudgetPage />);
		fireEvent.change(await picker(), { target: { value: "2" } });
		await waitFor(() => expect(balanceTotal()).toBe("1 000,00 SEK"));

		fireEvent.click(deleteButton("Expense 22"));
		await answerConfirm("Supprimer");

		await waitFor(() =>
			expect(text()).toContain("Total des dépenses : 900,00 SEK"),
		);
		expect(removeExpense).toHaveBeenCalledWith(2, 22);
		expect(balanceTotal()).toBe("900,00 SEK");
		expect(screen.queryByText("Expense 22")).not.toBeInTheDocument();
		expect(fetchBudgets).toHaveBeenCalledTimes(1);
	});

	it("unlocks the currency once the last expense is deleted", async () => {
		removeExpense.mockResolvedValue(undefined);
		renderWithIntl(<BudgetPage />);
		await picker();
		expect(screen.queryByLabelText("Devise du budget")).toBeNull();

		fireEvent.click(deleteButton("Expense 11"));
		await answerConfirm("Supprimer");

		expect(await screen.findByLabelText("Devise du budget")).toBeVisible();
	});

	it("reads the budgets again when a flatmate deleted the expense first", async () => {
		removeExpense.mockRejectedValue(new AppError("notFound"));
		renderWithIntl(<BudgetPage />);
		await picker();
		fetchBudgets.mockResolvedValue([{ ...main, expenses: [] }]);

		fireEvent.click(deleteButton("Expense 11"));
		await answerConfirm("Supprimer");

		expect(await screen.findByRole("alert")).toBeVisible();
		await waitFor(() =>
			expect(screen.queryByText("Expense 11")).not.toBeInTheDocument(),
		);
	});

	it("opens an additional budget and shows it", async () => {
		create.mockResolvedValue({
			id: 3,
			name: "Fêtes",
			currency: "CHF",
			flat_share: 1,
			is_main: false,
			expenses: [],
			repayments: [],
		});
		renderWithIntl(<BudgetPage />);
		await picker();

		fireEvent.click(screen.getByRole("button", { name: "Créer un budget" }));
		fireEvent.change(screen.getByLabelText("Nom du budget"), {
			target: { value: "Fêtes" },
		});
		fireEvent.change(screen.getByLabelText("Devise"), {
			target: { value: "CHF" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Créer le budget" }));

		await waitFor(async () => expect(await picker()).toHaveValue("3"));
		expect(
			screen.getAllByRole("option", { name: /Fêtes \(CHF\)/ }),
		).toHaveLength(1);
		expect(screen.getByLabelText("Montant (CHF)")).toBeVisible();
		// Empty: its currency can still be changed, and it can be deleted.
		expect(screen.getByLabelText("Devise du budget")).toHaveValue("CHF");
		expect(
			screen.getByRole("button", { name: "Supprimer ce budget" }),
		).toBeVisible();
	});

	it("renames the budget that is shown", async () => {
		(renameBudget as jest.Mock).mockResolvedValue({ ...trip, name: "Suède" });
		renderWithIntl(<BudgetPage />);
		fireEvent.change(await picker(), { target: { value: "2" } });

		fireEvent.click(screen.getByRole("button", { name: "Renommer ce budget" }));
		fireEvent.change(screen.getByLabelText("Nom du budget"), {
			target: { value: "Suède" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

		expect(
			await screen.findByRole("option", { name: "Suède (SEK)" }),
		).toBeInTheDocument();
		expect(renameBudget).toHaveBeenCalledWith(2, "Suède");
		// Its expenses are still there.
		expect(screen.getAllByText("Expense 21").length).toBeGreaterThan(0);
	});

	it("deletes an empty additional budget and goes back to the main one", async () => {
		fetchBudgets.mockResolvedValue([main, { ...trip, expenses: [] }]);
		remove.mockResolvedValue(undefined);
		renderWithIntl(<BudgetPage />);
		fireEvent.change(await picker(), { target: { value: "2" } });

		fireEvent.click(
			screen.getByRole("button", { name: "Supprimer ce budget" }),
		);
		await answerConfirm("Supprimer");

		expect(remove).toHaveBeenCalledWith(2);
		await waitFor(async () => expect(await picker()).toHaveValue("1"));
		expect(
			screen.queryByRole("option", { name: /Vacances/ }),
		).not.toBeInTheDocument();
		expect(text()).toContain("Total des dépenses : 30,00 €");
	});

	it("never offers to delete the main budget", async () => {
		fetchBudgets.mockResolvedValue([{ ...main, expenses: [] }]);
		renderWithIntl(<BudgetPage />);
		await picker();

		expect(
			screen.queryByRole("button", { name: "Supprimer ce budget" }),
		).not.toBeInTheDocument();
		expect(
			screen.getByText("Le budget principal ne peut pas être supprimé."),
		).toBeVisible();
	});

	it("says so when the flat has no budget", async () => {
		fetchBudgets.mockResolvedValue([]);
		renderWithIntl(<BudgetPage />);

		expect(
			await screen.findByText("Cette colocation n’a pas encore de budget."),
		).toBeVisible();
	});

	it("says so when the budgets cannot be loaded", async () => {
		const logged = jest.spyOn(console, "error").mockImplementation(() => {});
		fetchBudgets.mockRejectedValue(new AppError("budgetFetchFailed"));
		renderWithIntl(<BudgetPage />);

		expect(
			await screen.findByText(/Impossible de charger le budget. Réessaie./),
		).toBeVisible();
		logged.mockRestore();
	});
});
