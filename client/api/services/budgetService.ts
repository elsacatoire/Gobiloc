import { apiErrorKey } from "@/api/apiError";
import { AppError } from "@/i18n/errors";
import type { BudgetType, FlatmateBalanceType } from "@/types/BudgetType";
import type { ExpenseDTO, ExpenseType } from "@/types/ExpenseType";
import { apiFlatClient } from "@/utils/api";
import type { Currency } from "@/utils/currency";

// The budget of the flat, or null when it has none. The API answers a list,
// and a flat has one budget, created with it.
export const fetchFlatBudget = async (): Promise<BudgetType | null> => {
	try {
		const response = await apiFlatClient.get("/budget/");
		return response.data[0] ?? null;
	} catch (error) {
		throw new AppError("budgetFetchFailed");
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

export const getFlatmatesBalance = async (): Promise<FlatmateBalanceType[]> => {
	try {
		const response = await apiFlatClient.get("/users_with_expenses/");
		return response.data;
	} catch (error) {
		throw new AppError("balanceFetchFailed");
	}
};
