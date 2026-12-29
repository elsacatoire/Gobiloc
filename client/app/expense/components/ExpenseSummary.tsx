"use client";

import { Card, CardContent } from "@/app/components/ui/card";
import type { ExpenseType } from "@/types/ExpenseType";
import { formatAmount } from "@/utils/currency";
import { totalByMonth } from "@/utils/months";
import { useFormatter, useLocale, useTranslations } from "next-intl";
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
	const format = useFormatter();
	if (expenses.length === 0) {
		return;
	}

	const total = expenses.reduce(
		(acc, expense) => acc + Number.parseFloat(expense.amount),
		0,
	);

	return (
		<Card>
			<CardContent className="flex flex-col gap-2 p-3">
				<h1 className="text-right font-bold">
					{t.rich("total", {
						total: formatAmount(total, currency, locale),
						amount: (chunks) => <span className="text-teal-700">{chunks}</span>,
					})}
				</h1>
				<details className="text-sm">
					<summary className="cursor-pointer font-semibold">
						{t("byMonth")}
					</summary>
					<ul className="mt-1">
						{totalByMonth(expenses).map(({ month, total }) => (
							<li key={month.getTime()}>
								{t("month", {
									month: format.dateTime(month, {
										month: "long",
										year: "numeric",
									}),
									total: formatAmount(total, currency, locale),
								})}
							</li>
						))}
					</ul>
				</details>
			</CardContent>
		</Card>
	);
};

export default ExpenseSummary;
