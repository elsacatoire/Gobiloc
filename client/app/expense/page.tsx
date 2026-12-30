"use client";

import { budgetsQuery, changeData } from "@/api/queries";
import { deleteExpense } from "@/api/services/budgetService";
import PageContainer from "@/app/components/common/PageContainer";
import PageStatus from "@/app/components/common/PageStatus";
import PageTitle from "@/app/components/common/PageTitle";
import type { BudgetType } from "@/types/BudgetType";
import type { ExpenseType } from "@/types/ExpenseType";
import { useAuth } from "@/utils/auth/useAuth";
import withAuth from "@/utils/auth/withAuth";
import type { Currency } from "@/utils/currency";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import BudgetCurrency from "./components/BudgetCurrency";
import BudgetPicker from "./components/BudgetPicker";
import ExpenseForm from "./components/ExpenseForm";
import ExpenseList from "./components/ExpenseList";
import ExpenseSummary from "./components/ExpenseSummary";
import FlatmatesBalance from "./components/FlatmatesBalance";

const ExpensePage = () => {
	const t = useTranslations("budget");
	const tTitles = useTranslations("common.titles");
	const { user } = useAuth();
	const queryClient = useQueryClient();
	const query = budgetsQuery(user?.flat_id);
	// The budgets of the flat, the main one first, and the one that is shown.
	const { data, isLoading, error } = useQuery(query);
	const budgets = data ?? [];
	const [selectedId, setSelectedId] = useState<number | null>(null);

	// The main budget until another one is chosen, and again when the chosen
	// one is deleted.
	const budget =
		budgets.find((item) => item.id === selectedId) ?? budgets[0] ?? null;
	const expenses = budget?.expenses ?? [];

	const updateBudget = (
		budgetId: number,
		change: (current: BudgetType) => BudgetType,
	) => {
		changeData(queryClient, query, (current) =>
			current.map((item) => (item.id === budgetId ? change(item) : item)),
		);
	};

	// Each handler names its budget: an answer of the API that comes back
	// after the user switched must not land in the budget now shown.
	const handleExpenseAdded = (budgetId: number, newExpense: ExpenseType) => {
		updateBudget(budgetId, (current) => ({
			...current,
			expenses: [...current.expenses, newExpense],
		}));
	};

	const handleDeleteExpense = async (budgetId: number, expenseId: number) => {
		try {
			await deleteExpense(budgetId, expenseId);
		} catch (failure) {
			// A flatmate may have deleted it first: read the budgets again.
			void queryClient.invalidateQueries({ queryKey: query.queryKey });
			throw failure;
		}
		updateBudget(budgetId, (current) => ({
			...current,
			expenses: current.expenses.filter((expense) => expense.id !== expenseId),
		}));
	};

	const handleCurrencyChanged = (budgetId: number, currency: Currency) => {
		updateBudget(budgetId, (current) => ({ ...current, currency }));
	};

	const handleBudgetCreated = (created: BudgetType) => {
		changeData(queryClient, query, (current) => [...current, created]);
		setSelectedId(created.id);
	};

	const handleBudgetRenamed = (renamed: BudgetType) => {
		updateBudget(renamed.id, () => renamed);
	};

	const handleBudgetDeleted = (budgetId: number) => {
		changeData(queryClient, query, (current) =>
			current.filter((item) => item.id !== budgetId),
		);
		setSelectedId(null);
	};

	if (!data) {
		return <PageStatus isLoading={isLoading} error={error} />;
	}
	if (!budget) {
		return <p>{t("noBudget")}</p>;
	}

	return (
		<PageContainer width="wide">
			<PageTitle hidden>{tTitles("budget")}</PageTitle>
			<PageStatus error={error} />
			<div className="flex flex-col gap-3">
				<BudgetPicker
					budgets={budgets}
					selected={budget}
					onSelect={setSelectedId}
					onCreated={handleBudgetCreated}
					onRenamed={handleBudgetRenamed}
					onDeleted={handleBudgetDeleted}
				/>
				{/* Keyed by budget: nothing typed or loaded for one budget is
				    shown for another. */}
				<div
					key={budget.id}
					className="flex flex-col md:flex-row gap-3 md:gap-7"
				>
					<div className="flex flex-col gap-3 min-w-fit">
						<ExpenseForm
							onExpenseAdded={(expense) =>
								handleExpenseAdded(budget.id, expense)
							}
							budgetId={budget.id}
							currency={budget.currency}
						/>
						<div className="md:hidden">
							<ExpenseList
								expenses={expenses}
								currency={budget.currency}
								onDelete={(id) => handleDeleteExpense(budget.id, id)}
							/>
						</div>
						<ExpenseSummary expenses={expenses} currency={budget.currency} />
						<FlatmatesBalance expenses={expenses} currency={budget.currency} />
						<BudgetCurrency
							budgetId={budget.id}
							currency={budget.currency}
							hasExpenses={expenses.length > 0}
							onCurrencyChanged={(currency) =>
								handleCurrencyChanged(budget.id, currency)
							}
						/>
					</div>
					<div className="hidden md:block w-full">
						<ExpenseList
							expenses={expenses}
							currency={budget.currency}
							onDelete={(id) => handleDeleteExpense(budget.id, id)}
						/>
					</div>
				</div>
			</div>
		</PageContainer>
	);
};

export default withAuth(ExpensePage);
