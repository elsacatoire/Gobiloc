"use client";

import { handleError } from "@/api/handleError";
import { fetchFlatBudget } from "@/api/services/budgetService";
import type { ErrorKey } from "@/i18n/errors";
import type { BudgetType } from "@/types/BudgetType";
import type { ExpenseType } from "@/types/ExpenseType";
import isAuth from "@/utils/auth/isAuth";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import BudgetCurrency from "./components/BudgetCurrency";
import ExpenseForm from "./components/ExpenseForm";
import ExpenseList from "./components/ExpenseList";
import ExpenseSummary from "./components/ExpenseSummary";
import FlatmatesBalance from "./components/FlatmatesBalance";

const ExpensePage: React.FC = () => {
	const t = useTranslations("budget");
	const tCommon = useTranslations("common");
	const tErrors = useTranslations("errors");
	const [expenses, setExpenses] = useState<ExpenseType[]>([]);
	const [budget, setBudget] = useState<BudgetType | null>(null);
	const didMountRef = useRef(false);
	const [isLoading, setLoading] = useState(true);
	const [error, setError] = useState<ErrorKey | null>(null);

	const onExpenseAdded = (newExpense: ExpenseType) => {
		setExpenses((prevExpenses) => [...prevExpenses, newExpense]);
	};

	const onCurrencyChanged = (currency: string) => {
		setBudget((current) => (current ? { ...current, currency } : current));
	};

	useEffect(() => {
		if (didMountRef.current) return;
		didMountRef.current = true;
		const getExpenses = async () => {
			try {
				const data = await fetchFlatBudget();
				setBudget(data);
				setExpenses(data?.expenses ?? []);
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
			<div className="flex flex-col">
				<div className="flex flex-col md:flex-row gap-3 md:gap-7">
					<div className="flex flex-col gap-3 min-w-fit">
						<ExpenseForm
							onExpenseAdded={onExpenseAdded}
							budgetId={budget.id}
							currency={budget.currency}
						/>
						<div className="md:hidden">
							<ExpenseList expenses={expenses} currency={budget.currency} />
						</div>
						<ExpenseSummary expenses={expenses} currency={budget.currency} />
						<FlatmatesBalance expenses={expenses} currency={budget.currency} />
						<BudgetCurrency
							budgetId={budget.id}
							currency={budget.currency}
							hasExpenses={expenses.length > 0}
							onCurrencyChanged={onCurrencyChanged}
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
