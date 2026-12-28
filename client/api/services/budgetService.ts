import { apiErrorKey } from "@/api/apiError";
import { AppError } from "@/i18n/errors";
import type { BudgetType, FlatmateBalanceType } from "@/types/BudgetType";
import type { ExpenseDTO, ExpenseType } from "@/types/ExpenseType";
import { apiFlatClient } from "@/utils/api";
import type { Currency } from "@/utils/currency";

// The budgets of the flat, each with its expenses. The main budget, created
// with the flat, comes first; the others are additional budgets.
export const fetchFlatBudgets = async (): Promise<BudgetType[]> => {
	try {
		const response = await apiFlatClient.get("/budget/");
		return response.data;
	} catch (error) {
		throw new AppError("budgetFetchFailed");
	}
};

// Opens an additional budget for the flat, in its own currency.
export const createBudget = async (
	name: string,
	currency: Currency,
): Promise<BudgetType> => {
	try {
		const response = await apiFlatClient.post("/budget/", { name, currency });
		return response.data;
	} catch (error) {
		throw new AppError(apiErrorKey(error) ?? "budgetCreateFailed");
	}
};

// Deletes an additional budget. The API refuses the main budget
// (`main_budget_not_deletable`) and a budget that has expenses
// (`budget_has_expenses`).
export const deleteBudget = async (budgetId: number): Promise<void> => {
	try {
		await apiFlatClient.delete(`/budget/${budgetId}/`);
	} catch (error) {
		throw new AppError(apiErrorKey(error) ?? "budgetDeleteFailed");
	}
};

// Changes the currency of a budget. The API accepts it while the budget has
// no expense, and refuses with `currency_not_changeable` afterwards.
export const updateBudgetCurrency = async (
	budgetId: number,
	currency: Currency,
): Promise<BudgetType> => {
	try {
		const response = await apiFlatClient.patch(`/budget/${budgetId}/`, {
			currency,
		});
		return response.data;
	} catch (error) {
		throw new AppError(apiErrorKey(error) ?? "currencySaveFailed");
	}
};

export const createExpense = async (
	expense: ExpenseDTO,
	flatBudgetId: number,
): Promise<ExpenseType> => {
	try {
		const response = await apiFlatClient.post(
			`/budget/${flatBudgetId}/expense/`,
			expense,
		);
		return response.data;
	} catch (error) {
		throw new AppError(apiErrorKey(error) ?? "expenseCreateFailed");
	}
};

// What each flatmate paid in one budget, in the currency of that budget.
// Amounts of two budgets are never added: they may be in different currencies.
export const getFlatmatesBalance = async (
	budgetId: number,
): Promise<FlatmateBalanceType[]> => {
	try {
		const response = await apiFlatClient.get(
			`/budget/${budgetId}/users_with_expenses/`,
		);
		return response.data;
	} catch (error) {
		throw new AppError("balanceFetchFailed");
	}
};
