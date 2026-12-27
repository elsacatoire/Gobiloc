"use client";

import { Card, CardContent } from "@/app/components/ui/card";
import type { ExpenseType } from "@/types/ExpenseType";
import { useTranslations } from "next-intl";
import type React from "react";

type ExpenseSummaryProps = {
	expenses: ExpenseType[];
};

const ExpenseSummary: React.FC<ExpenseSummaryProps> = ({ expenses }) => {
	const t = useTranslations("budget.summary");
	if (expenses.length === 0) {
		return;
	}

	const total = expenses
		.reduce((acc, expense) => acc + Number.parseFloat(expense.amount), 0)
		.toFixed(2);

	return (
		<Card>
			<CardContent className="flex p-3 justify-end ">
				<h1 className="font-bold">
					{t.rich("total", {
						total: `${total}€`,
						amount: (chunks) => <span className="text-teal-700">{chunks}</span>,
					})}
				</h1>
			</CardContent>
		</Card>
	);
};

export default ExpenseSummary;
