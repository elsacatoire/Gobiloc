"use client";

import { fetchFlatBudget } from "@/api/services/budgetService";
import PageStatus from "@/app/components/customsComponents/common/PageStatus";
import type { ExpenseType } from "@/types/ExpenseType";
import isAuth from "@/utils/auth/isAuth";
import type { Currency } from "@/utils/currency";
import { useLoad } from "@/utils/useLoad";
import { useTranslations } from "next-intl";
import { useState } from "react";
import BudgetCurrency from "./components/BudgetCurrency";
import ExpenseForm from "./components/ExpenseForm";
import ExpenseList from "./components/ExpenseList";
import ExpenseSummary from "./components/ExpenseSummary";
import FlatmatesBalance from "./components/FlatmatesBalance";

const ExpensePage: React.FC = () => {
	const t = useTranslations("budget");
	const [expenses, setExpenses] = useState<ExpenseType[]>([]);
	const {
		data: budget,
		setData: setBudget,
		isLoading,
		error,
	} = useLoad(async () => {
		const data = await fetchFlatBudget();
		setExpenses(data?.expenses ?? []);
		return data;
	});

	const onExpenseAdded = (newExpense: ExpenseType) => {
		setExpenses((prevExpenses) => [...prevExpenses, newExpense]);
	};

	const onCurrencyChanged = (currency: Currency) => {
		setBudget((current) => (current ? { ...current, currency } : current));
	};

	if (isLoading || error) {
		return <PageStatus isLoading={isLoading} error={error} />;
	}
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
