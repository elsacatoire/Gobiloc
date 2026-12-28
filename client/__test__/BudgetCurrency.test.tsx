import { updateBudgetCurrency } from "@/api/services/budgetService";
import BudgetCurrency from "@/app/expense/components/BudgetCurrency";
import { AppError } from "@/i18n/errors";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { aBudget } from "./fixtures/budget";
import { renderWithIntl } from "./helpers/render";
import { plainSpaces } from "./helpers/spaces";

jest.mock("@/api/services/budgetService", () => ({
	updateBudgetCurrency: jest.fn(),
}));

const update = updateBudgetCurrency as jest.Mock;
const onCurrencyChanged = jest.fn();

const renderCurrency = (hasExpenses: boolean, locale: "fr" | "en" = "fr") =>
	renderWithIntl(
		<BudgetCurrency
			budgetId={9}
			currency="EUR"
			hasExpenses={hasExpenses}
			onCurrencyChanged={onCurrencyChanged}
		/>,
		{ locale },
	);

beforeEach(() => {
	update.mockReset();
	onCurrencyChanged.mockReset();
});

describe("BudgetCurrency", () => {
	it("lets the currency of a budget without expense be changed", async () => {
		update.mockResolvedValue(aBudget({ id: 9, currency: "SEK" }));
		renderCurrency(false);

		const select = screen.getByLabelText("Devise du budget");
		expect(select).toHaveValue("EUR");
		expect(select).toHaveAccessibleDescription(
			"Tu peux changer la devise tant que le budget n’a aucune dépense. Après la première dépense, elle ne peut plus être modifiée.",
		);
		expect(screen.getAllByRole("option")).toHaveLength(12);

		fireEvent.change(select, { target: { value: "SEK" } });

		expect(update).toHaveBeenCalledWith(9, "SEK");
		await waitFor(() => expect(onCurrencyChanged).toHaveBeenCalledWith("SEK"));
	});

	it("shows the currency as fixed once the budget has an expense", () => {
		const { container } = renderCurrency(true);

		expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
		expect(plainSpaces(container.textContent ?? "")).toBe(
			"Devise du budget : EUR – euroLa devise ne peut plus être modifiée : le budget a déjà une dépense.",
		);
	});

	it("writes the fixed currency in English", () => {
		const { container } = renderCurrency(true, "en");

		expect(container.textContent).toBe(
			"Budget currency: EUR – EuroThe currency can no longer be changed: the budget already has an expense.",
		);
	});

	it("says so when the change is refused, and keeps the currency", async () => {
		update.mockRejectedValue(new AppError("currencyNotChangeable"));
		renderCurrency(false);

		fireEvent.change(screen.getByLabelText("Devise du budget"), {
			target: { value: "USD" },
		});

		const alert = await screen.findByRole("alert");
		expect(plainSpaces(alert.textContent ?? "")).toBe(
			"La devise ne peut plus être modifiée : le budget a déjà une dépense.",
		);
		expect(onCurrencyChanged).not.toHaveBeenCalled();
		expect(screen.getByLabelText("Devise du budget")).toHaveValue("EUR");
	});

	it("says so when the change cannot be saved", async () => {
		update.mockRejectedValue(new AppError("currencySaveFailed"));
		renderCurrency(false);

		fireEvent.change(screen.getByLabelText("Devise du budget"), {
			target: { value: "USD" },
		});

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Impossible de modifier la devise. Réessaie.",
		);
	});
});
