"use client";

import { handleError } from "@/api/handleError";
import { fetchFlatBudgets } from "@/api/services/budgetService";
import type { ErrorKey } from "@/i18n/errors";
import type { BudgetType } from "@/types/BudgetType";
import type { ExpenseType } from "@/types/ExpenseType";
import isAuth from "@/utils/auth/isAuth";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import BudgetCurrency from "./components/BudgetCurrency";
import BudgetPicker from "./components/BudgetPicker";
import ExpenseForm from "./components/ExpenseForm";
import ExpenseList from "./components/ExpenseList";
import ExpenseSummary from "./components/ExpenseSummary";
import FlatmatesBalance from "./components/FlatmatesBalance";

const ExpensePage: React.FC = () => {
	const t = useTranslations("budget");
	const tCommon = useTranslations("common");
	const tErrors = useTranslations("errors");
	// The budgets of the flat, the main one first, and the one that is shown.
	const [budgets, setBudgets] = useState<BudgetType[]>([]);
	const [selectedId, setSelectedId] = useState<number | null>(null);
	const didMountRef = useRef(false);
	const [isLoading, setLoading] = useState(true);
	const [error, setError] = useState<ErrorKey | null>(null);

	// The main budget until another one is chosen, and again when the chosen
	// one is deleted.
	const budget =
		budgets.find((item) => item.id === selectedId) ?? budgets[0] ?? null;
	const expenses = budget?.expenses ?? [];

	const updateBudget = (
		budgetId: number,
		change: (current: BudgetType) => BudgetType,
	) => {
		setBudgets((current) =>
			current.map((item) => (item.id === budgetId ? change(item) : item)),
		);
	};

	// Each handler names its budget: an answer of the API that comes back
	// after the user switched must not land in the budget now shown.
	const onExpenseAdded = (budgetId: number, newExpense: ExpenseType) => {
		updateBudget(budgetId, (current) => ({
			...current,
			expenses: [...current.expenses, newExpense],
		}));
	};

	const onCurrencyChanged = (budgetId: number, currency: string) => {
		updateBudget(budgetId, (current) => ({ ...current, currency }));
	};

	const onBudgetCreated = (created: BudgetType) => {
		setBudgets((current) => [...current, created]);
		setSelectedId(created.id);
	};

	const onBudgetDeleted = (budgetId: number) => {
		setBudgets((current) => current.filter((item) => item.id !== budgetId));
		setSelectedId(null);
	};

	useEffect(() => {
		if (didMountRef.current) return;
		didMountRef.current = true;
		const getExpenses = async () => {
			try {
				setBudgets(await fetchFlatBudgets());
			} catch (error) {
				console.error(error);
				setError(handleError(error));
			} finally {
				setLoading(false);
			}
		};
		getExpenses();
	}, []);

	/* ----- Render Loading or Error State ----- */
	if (isLoading) return <p>{tCommon("loading")}</p>;
	if (error)
		return <p>{tCommon("errorMessage", { message: tErrors(error) })}</p>;
	if (!budget) {
		return <p>{t("noBudget")}</p>;
	}

	return (
		<div className="max-w-5xl m-auto">
			<div className="flex flex-col gap-3">
				<BudgetPicker
					budgets={budgets}
					selected={budget}
					onSelect={setSelectedId}
					onCreated={onBudgetCreated}
					onDeleted={onBudgetDeleted}
				/>
				{/* Keyed by budget: nothing typed or loaded for one budget is
				    shown for another. */}
				<div
					key={budget.id}
					className="flex flex-col md:flex-row gap-3 md:gap-7"
				>
					<div className="flex flex-col gap-3 min-w-fit">
						<ExpenseForm
							onExpenseAdded={(expense) => onExpenseAdded(budget.id, expense)}
							budgetId={budget.id}
							currency={budget.currency}
						/>
						<div className="md:hidden">
							<ExpenseList expenses={expenses} currency={budget.currency} />
						</div>
						<ExpenseSummary expenses={expenses} currency={budget.currency} />
						<FlatmatesBalance
							budgetId={budget.id}
							expenses={expenses}
							currency={budget.currency}
						/>
						<BudgetCurrency
							budgetId={budget.id}
							currency={budget.currency}
							hasExpenses={expenses.length > 0}
							onCurrencyChanged={(currency) =>
								onCurrencyChanged(budget.id, currency)
							}
						/>
					</div>
					<div className="hidden md:block w-full">
						<ExpenseList expenses={expenses} currency={budget.currency} />
					</div>
				</div>
			</div>
		</div>
	);
};

export default isAuth(ExpensePage);
