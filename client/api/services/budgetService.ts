import { request } from "@/api/request";
import type { BudgetType, FlatmateBalanceType } from "@/types/BudgetType";
import type { ExpenseDTO, ExpenseType } from "@/types/ExpenseType";
import { apiFlatClient } from "@/utils/api";
import type { Currency } from "@/utils/currency";

// The budget of the flat, or null when it has none. The API answers a list,
// and a flat has one budget, created with it.
export const fetchFlatBudget = async (): Promise<BudgetType | null> => {
	const budgets = await request<BudgetType[]>(
		apiFlatClient.get("/budget/"),
		"budgetFetchFailed",
	);
	return budgets[0] ?? null;
};

// Changes the currency of a budget. The API accepts it while the budget has
// no expense, and refuses with `currency_not_changeable` afterwards.
export const updateBudgetCurrency = (
	budgetId: number,
	currency: Currency,
): Promise<BudgetType> =>
	request(
		apiFlatClient.patch(`/budget/${budgetId}/`, { currency }),
		"currencySaveFailed",
	);

export const createExpense = (
	expense: ExpenseDTO,
	flatBudgetId: number,
): Promise<ExpenseType> =>
	request(
		apiFlatClient.post(`/budget/${flatBudgetId}/expense/`, expense),
		"expenseCreateFailed",
	);

export const getFlatmatesBalance = (): Promise<FlatmateBalanceType[]> =>
	request(apiFlatClient.get("/users_with_expenses/"), "balanceFetchFailed");
