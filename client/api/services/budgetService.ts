import { request } from "@/api/request";
import type { BudgetType } from "@/types/BudgetType";
import type { ExpenseDTO, ExpenseType } from "@/types/ExpenseType";
import { apiFlatClient } from "@/utils/api";
import type { Currency } from "@/utils/currency";

// The budgets of the flat, each with its expenses. The main budget, created
// with the flat, comes first; the others are additional budgets.
export const fetchFlatBudgets = (): Promise<BudgetType[]> =>
	request(apiFlatClient.get("/budget/"), "budgetFetchFailed");

// Opens an additional budget for the flat, in its own currency.
export const createBudget = (
	name: string,
	currency: Currency,
): Promise<BudgetType> =>
	request(
		apiFlatClient.post("/budget/", { name, currency }),
		"budgetCreateFailed",
	);

// Deletes an additional budget. The API refuses the main budget
// (`main_budget_not_deletable`) and a budget that has expenses
// (`budget_has_expenses`).
export const deleteBudget = (budgetId: number): Promise<void> =>
	request(apiFlatClient.delete(`/budget/${budgetId}/`), "budgetDeleteFailed");

export const renameBudget = (
	budgetId: number,
	name: string,
): Promise<BudgetType> =>
	request(
		apiFlatClient.patch(`/budget/${budgetId}/`, { name }),
		"budgetRenameFailed",
	);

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

// Deletes an expense. The API lets any member of the flat do it.
export const deleteExpense = (
	budgetId: number,
	expenseId: number,
): Promise<void> =>
	request(
		apiFlatClient.delete(`/budget/${budgetId}/expense/${expenseId}/`),
		"expenseDeleteFailed",
	);
