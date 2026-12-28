import { createBudget, deleteBudget } from "@/api/services/budgetService";
import BudgetPicker from "@/app/expense/components/BudgetPicker";
import { AppError } from "@/i18n/errors";
import type { BudgetType } from "@/types/BudgetType";
import type { Currency } from "@/utils/currency";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { renderWithIntl } from "./helpers/render";
import { plainSpaces } from "./helpers/spaces";

jest.mock("@/api/services/budgetService", () => ({
	createBudget: jest.fn(),
	deleteBudget: jest.fn(),
}));

const create = createBudget as jest.Mock;
const remove = deleteBudget as jest.Mock;
const onSelect = jest.fn();
const onCreated = jest.fn();
const onDeleted = jest.fn();

const budget = (
	id: number,
	name: string,
	currency: Currency,
	expenseCount = 0,
): BudgetType => ({
	id,
	name,
	currency,
	flat_share: 1,
	is_main: id === 1,
	expenses: Array.from({ length: expenseCount }, (_, index) => ({
		id: id * 100 + index,
		budget: id,
		description: "x",
		amount: "1.00",
		date: new Date("2026-12-24").toISOString(),
		user: 7,
		username: "sam",
	})),
});

const main = budget(1, "Budget commun", "EUR", 1);
const trip = budget(2, "Vacances", "SEK");
const works = budget(3, "Travaux", "EUR", 2);
const budgets = [main, trip, works];

const renderPicker = (selected: BudgetType, locale: "fr" | "en" = "fr") =>
	renderWithIntl(
		<BudgetPicker
			budgets={budgets}
			selected={selected}
			onSelect={onSelect}
			onCreated={onCreated}
			onDeleted={onDeleted}
		/>,
		{ locale },
	);

let confirm: jest.SpyInstance;

beforeEach(() => {
	jest.resetAllMocks();
	confirm = jest.spyOn(window, "confirm").mockReturnValue(true);
});

afterEach(() => {
	confirm.mockRestore();
});

describe("BudgetPicker", () => {
	it("lists the budgets with their currency and says which is the main one", () => {
		renderPicker(main);

		const select = screen.getByLabelText("Budget affiché");
		expect(select).toHaveValue("1");
		expect(
			screen.getAllByRole("option").map((option) => option.textContent),
		).toEqual([
			"Budget commun (EUR) – budget principal",
			"Vacances (SEK)",
			"Travaux (EUR)",
		]);
	});

	it("writes the options in English", () => {
		renderPicker(main, "en");

		expect(screen.getByLabelText("Budget shown")).toBeVisible();
		expect(screen.getAllByRole("option")[0]).toHaveTextContent(
			"Budget commun (EUR) – main budget",
		);
		expect(
			screen.getByText("The main budget cannot be deleted."),
		).toBeVisible();
	});

	it("switches to the budget that is chosen", () => {
		renderPicker(main);

		fireEvent.change(screen.getByLabelText("Budget affiché"), {
			target: { value: "2" },
		});

		expect(onSelect).toHaveBeenCalledWith(2);
	});

	it("does not offer to delete the main budget, and says why", () => {
		renderPicker(main);

		expect(
			screen.queryByRole("button", { name: "Supprimer ce budget" }),
		).not.toBeInTheDocument();
		expect(screen.getByLabelText("Budget affiché")).toHaveAccessibleDescription(
			"Le budget principal ne peut pas être supprimé.",
		);
	});

	it("does not offer to delete a budget that has expenses, and counts them", () => {
		renderPicker(works);

		expect(
			screen.queryByRole("button", { name: "Supprimer ce budget" }),
		).not.toBeInTheDocument();
		expect(
			plainSpaces(
				screen.getByText(/2 dépenses dans ce budget/).textContent ?? "",
			),
		).toBe("2 dépenses dans ce budget : il ne peut pas être supprimé.");
	});

	it("deletes an empty additional budget after a confirmation", async () => {
		remove.mockResolvedValue(undefined);
		renderPicker(trip);

		fireEvent.click(
			screen.getByRole("button", { name: "Supprimer ce budget" }),
		);

		expect(plainSpaces(confirm.mock.calls[0][0])).toBe(
			"Supprimer le budget « Vacances » ? Cette action est définitive.",
		);
		expect(remove).toHaveBeenCalledWith(2);
		await waitFor(() => expect(onDeleted).toHaveBeenCalledWith(2));
	});

	it("keeps the budget when the confirmation is refused", () => {
		confirm.mockReturnValue(false);
		renderPicker(trip);

		fireEvent.click(
			screen.getByRole("button", { name: "Supprimer ce budget" }),
		);

		expect(remove).not.toHaveBeenCalled();
		expect(onDeleted).not.toHaveBeenCalled();
	});

	it("says so when the API refuses the deletion", async () => {
		remove.mockRejectedValue(new AppError("budgetHasExpenses"));
		renderPicker(trip);

		fireEvent.click(
			screen.getByRole("button", { name: "Supprimer ce budget" }),
		);

		const alert = await screen.findByRole("alert");
		expect(plainSpaces(alert.textContent ?? "")).toBe(
			"Ce budget a des dépenses : il ne peut pas être supprimé.",
		);
		expect(onDeleted).not.toHaveBeenCalled();
	});

	it("opens an additional budget with a name and a currency", async () => {
		const created = budget(4, "Fêtes", "CHF");
		create.mockResolvedValue(created);
		renderPicker(main);

		fireEvent.click(screen.getByRole("button", { name: "Créer un budget" }));
		expect(screen.getByLabelText("Devise")).toHaveValue("EUR");
		expect(
			screen.getByLabelText("Devise").querySelectorAll("option"),
		).toHaveLength(12);
		fireEvent.change(screen.getByLabelText("Nom du budget"), {
			target: { value: "  Fêtes " },
		});
		fireEvent.change(screen.getByLabelText("Devise"), {
			target: { value: "CHF" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Créer le budget" }));

		expect(create).toHaveBeenCalledWith("Fêtes", "CHF");
		await waitFor(() => expect(onCreated).toHaveBeenCalledWith(created));
		// The form closes once the budget exists.
		await waitFor(() =>
			expect(screen.queryByLabelText("Nom du budget")).not.toBeInTheDocument(),
		);
	});

	it("asks for a name before calling the API", () => {
		renderPicker(main);

		fireEvent.click(screen.getByRole("button", { name: "Créer un budget" }));
		fireEvent.click(screen.getByRole("button", { name: "Créer le budget" }));

		expect(screen.getByRole("alert")).toHaveTextContent(
			"Donne un nom au budget.",
		);
		expect(create).not.toHaveBeenCalled();
	});

	it("keeps the form when the budget cannot be created", async () => {
		create.mockRejectedValue(new AppError("budgetCreateFailed"));
		renderPicker(main);

		fireEvent.click(screen.getByRole("button", { name: "Créer un budget" }));
		fireEvent.change(screen.getByLabelText("Nom du budget"), {
			target: { value: "Fêtes" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Créer le budget" }));

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Impossible de créer le budget. Réessaie.",
		);
		expect(screen.getByLabelText("Nom du budget")).toHaveValue("Fêtes");
		expect(onCreated).not.toHaveBeenCalled();
	});

	it("closes the form on cancel", () => {
		renderPicker(main);

		fireEvent.click(screen.getByRole("button", { name: "Créer un budget" }));
		fireEvent.click(screen.getByRole("button", { name: "Annuler" }));

		expect(screen.queryByLabelText("Nom du budget")).not.toBeInTheDocument();
		expect(create).not.toHaveBeenCalled();
	});
});
