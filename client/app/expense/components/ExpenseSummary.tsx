"use client";

import { Card, CardContent } from "@/app/components/ui/card";
import type { ExpenseType } from "@/types/ExpenseType";
import { formatAmount } from "@/utils/currency";
import { useLocale, useTranslations } from "next-intl";
import type React from "react";

type ExpenseSummaryProps = {
	expenses: ExpenseType[];
	// The currency of the budget (ISO 4217 code).
	currency: string;
};

const ExpenseSummary: React.FC<ExpenseSummaryProps> = ({
	expenses,
	currency,
}) => {
	const t = useTranslations("budget.summary");
	const locale = useLocale();
	if (expenses.length === 0) {
		return;
	}

	const total = expenses.reduce(
		(acc, expense) => acc + Number.parseFloat(expense.amount),
		0,
	);

	return (
		<Card>
			<CardContent className="flex p-3 justify-end ">
				<h1 className="font-bold">
					{t.rich("total", {
						total: formatAmount(total, currency, locale),
						amount: (chunks) => <span className="text-teal-700">{chunks}</span>,
					})}
				</h1>
			</CardContent>
		</Card>
	);
};

export default ExpenseSummary;
