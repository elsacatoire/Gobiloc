import { request } from "@/api/request";
import type { Budget } from "@/types/budget";
import type { Expense, ExpenseDTO } from "@/types/expense";
import type { Repayment, RepaymentDTO } from "@/types/repayment";
import { apiFlatClient } from "@/utils/api";
import type { Currency } from "@/utils/currency";

// The main budget comes first.
export const fetchFlatBudgets = (): Promise<Budget[]> =>
	request(apiFlatClient.get("/budget/"), "budgetFetchFailed");

export const createBudget = (
	name: string,
	currency: Currency,
): Promise<Budget> =>
	request(
		apiFlatClient.post("/budget/", { name, currency }),
		"budgetCreateFailed",
	);

// The API refuses the main budget, and a budget that has expenses or repayments.
export const deleteBudget = (budgetId: number): Promise<void> =>
	request(apiFlatClient.delete(`/budget/${budgetId}/`), "budgetDeleteFailed");

export const renameBudget = (budgetId: number, name: string): Promise<Budget> =>
	request(
		apiFlatClient.patch(`/budget/${budgetId}/`, { name }),
		"budgetRenameFailed",
	);

// The API refuses it once the budget has an expense or a repayment.
export const updateBudgetCurrency = (
	budgetId: number,
	currency: Currency,
): Promise<Budget> =>
	request(
		apiFlatClient.patch(`/budget/${budgetId}/`, { currency }),
		"currencySaveFailed",
	);

export const createExpense = (
	expense: ExpenseDTO,
	flatBudgetId: number,
): Promise<Expense> =>
	request(
		apiFlatClient.post(`/budget/${flatBudgetId}/expense/`, expense),
		"expenseCreateFailed",
	);

// Any member of the flat can do it.
export const deleteExpense = (
	budgetId: number,
	expenseId: number,
): Promise<void> =>
	request(
		apiFlatClient.delete(`/budget/${budgetId}/expense/${expenseId}/`),
		"expenseDeleteFailed",
	);

export const createRepayment = (
	repayment: RepaymentDTO,
	budgetId: number,
): Promise<Repayment> =>
	request(
		apiFlatClient.post(`/budget/${budgetId}/repayment/`, repayment),
		"repaymentCreateFailed",
	);

// Any member of the flat can do it.
export const deleteRepayment = (
	budgetId: number,
	repaymentId: number,
): Promise<void> =>
	request(
		apiFlatClient.delete(`/budget/${budgetId}/repayment/${repaymentId}/`),
		"repaymentDeleteFailed",
	);
