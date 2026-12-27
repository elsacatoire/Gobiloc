"use client";

import { Card, CardContent } from "@/app/components/ui/card";
import {
	Table,
	TableBody,
	TableCell,
	TableRow,
} from "@/app/components/ui/table";
import { type Locale, formatLocales } from "@/i18n/config";
import type { ExpenseType } from "@/types/ExpenseType";
import { formatAmount } from "@/utils/currency";
import { useLocale, useTranslations } from "next-intl";
import React from "react";

type ExpenseListProps = {
	expenses: ExpenseType[];
	// The currency of the budget (ISO 4217 code).
	currency: string;
};

const formatDate = (date: Date | string | number, locale: Locale) => {
	const parsedDate = new Date(date);
	return parsedDate.getFullYear() === new Date().getFullYear()
		? parsedDate.toLocaleDateString(formatLocales[locale], {
				day: "2-digit",
				month: "2-digit",
			})
		: parsedDate.toLocaleDateString(formatLocales[locale]);
};

const ExpenseList: React.FC<ExpenseListProps> = React.memo(
	({ expenses, currency }) => {
		const t = useTranslations("budget.list");
		const locale = useLocale();
		const sortedExpenses = [...expenses].sort(
			(a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
		);

		return (
			<Card>
				<CardContent className="p-3">
					<h1 className="font-bold">{t("title")}</h1>
					{expenses.length < 1 ? (
						<p>{t("empty")}</p>
					) : (
						<Table className="w-full">
							<TableBody>
								{sortedExpenses.map((expense) => (
									<TableRow
										key={expense.id}
										className="w-full text-xs md:text-base"
									>
										<TableCell className="font-semibold">
											<div className="flex items-center gap-2">
												{expense.description}
											</div>
										</TableCell>
										<TableCell>
											<span className="text-slate-700">
												{formatDate(new Date(expense.date), locale)}
											</span>
										</TableCell>
										<TableCell className="italic">
											{expense.username ?? t("formerFlatmate")}
										</TableCell>
										<TableCell>
											{formatAmount(expense.amount, currency, locale)}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>
		);
	},
);

ExpenseList.displayName = "ExpenseList";

export default ExpenseList;
