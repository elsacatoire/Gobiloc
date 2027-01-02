"use client";

import { budgetsQuery, changeData } from "@/api/queries";
import { deleteExpense, deleteRepayment } from "@/api/services/budgetService";
import PageContainer from "@/app/components/common/PageContainer";
import PageStatus from "@/app/components/common/PageStatus";
import PageTitle from "@/app/components/common/PageTitle";
import type { Budget } from "@/types/budget";
import type { Expense } from "@/types/expense";
import type { Repayment } from "@/types/repayment";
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
import RepaymentList from "./components/RepaymentList";

const BudgetPage = () => {
	const t = useTranslations("budget");
	const tTitles = useTranslations("common.titles");
	const { user } = useAuth();
	const queryClient = useQueryClient();
	const query = budgetsQuery(user?.flat_id);
	const { data, isLoading, error } = useQuery(query);
	const budgets = data ?? [];
	const [selectedId, setSelectedId] = useState<number | null>(null);

	// The main budget, until another one is chosen or when the chosen one is deleted.
	const budget =
		budgets.find((item) => item.id === selectedId) ?? budgets[0] ?? null;

	const updateBudget = (
		budgetId: number,
		change: (current: Budget) => Budget,
	) => {
		changeData(queryClient, query, (current) =>
			current.map((item) => (item.id === budgetId ? change(item) : item)),
		);
	};

	// An answer that comes back after the user switched must not land in the budget now shown.
	const handleExpenseAdded = (budgetId: number, newExpense: Expense) => {
		updateBudget(budgetId, (current) => ({
			...current,
			expenses: [...current.expenses, newExpense],
		}));
	};

	const handleRepaymentAdded = (budgetId: number, added: Repayment) => {
		updateBudget(budgetId, (current) => ({
			...current,
			repayments: [...current.repayments, added],
		}));
	};

	const readAgainOnFailure = async (deletion: Promise<void>) => {
		try {
			await deletion;
		} catch (failure) {
			// A flatmate may have deleted it first: read the budgets again.
			void queryClient.invalidateQueries({ queryKey: query.queryKey });
			throw failure;
		}
	};

	const handleDeleteExpense = async (budgetId: number, expenseId: number) => {
		await readAgainOnFailure(deleteExpense(budgetId, expenseId));
		updateBudget(budgetId, (current) => ({
			...current,
			expenses: current.expenses.filter((expense) => expense.id !== expenseId),
		}));
	};

	const handleDeleteRepayment = async (
		budgetId: number,
		repaymentId: number,
	) => {
		await readAgainOnFailure(deleteRepayment(budgetId, repaymentId));
		updateBudget(budgetId, (current) => ({
			...current,
			repayments: current.repayments.filter(({ id }) => id !== repaymentId),
		}));
	};

	const handleCurrencyChanged = (budgetId: number, currency: Currency) => {
		updateBudget(budgetId, (current) => ({ ...current, currency }));
	};

	const handleBudgetCreated = (created: Budget) => {
		changeData(queryClient, query, (current) => [...current, created]);
		setSelectedId(created.id);
	};

	const handleBudgetRenamed = (renamed: Budget) => {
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
	const { expenses, repayments } = budget;

	return (
		<PageContainer width="wide">
			<PageTitle hiddenOnPhone>{tTitles("budget")}</PageTitle>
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
				{/* Keyed by budget: nothing typed for one is shown for another. */}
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
								formerFlatmates={budget.former_flatmates}
								currency={budget.currency}
								onDelete={(id) => handleDeleteExpense(budget.id, id)}
							/>
						</div>
						<ExpenseSummary expenses={expenses} currency={budget.currency} />
						<FlatmatesBalance
							budget={budget}
							onRepaymentAdded={(added) =>
								handleRepaymentAdded(budget.id, added)
							}
						/>
						{repayments.length > 0 && (
							<RepaymentList
								repayments={repayments}
								formerFlatmates={budget.former_flatmates}
								currency={budget.currency}
								onDelete={(id) => handleDeleteRepayment(budget.id, id)}
							/>
						)}
						<BudgetCurrency
							budgetId={budget.id}
							currency={budget.currency}
							isUsed={expenses.length > 0 || repayments.length > 0}
							onCurrencyChanged={(currency) =>
								handleCurrencyChanged(budget.id, currency)
							}
						/>
					</div>
					<div className="hidden md:block w-full">
						<ExpenseList
							expenses={expenses}
							formerFlatmates={budget.former_flatmates}
							currency={budget.currency}
							onDelete={(id) => handleDeleteExpense(budget.id, id)}
						/>
					</div>
				</div>
			</div>
		</PageContainer>
	);
};

export default withAuth(BudgetPage);
