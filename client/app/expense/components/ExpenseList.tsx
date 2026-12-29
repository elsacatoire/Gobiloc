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
import type React from "react";

type ExpenseListProps = {
	expenses: ExpenseType[];
	// The currency of the budget (ISO 4217 code).
	currency: string;
};

const formatDate = (date: string, locale: Locale) => {
	const parsedDate = new Date(date);
	return parsedDate.getFullYear() === new Date().getFullYear()
		? parsedDate.toLocaleDateString(formatLocales[locale], {
				day: "2-digit",
				month: "2-digit",
			})
		: parsedDate.toLocaleDateString(formatLocales[locale]);
};

// A component of its own: a new expense renders its row, not all the others.
const ExpenseRow = ({
	expense,
	currency,
}: { expense: ExpenseType; currency: string }) => {
	const t = useTranslations("budget.list");
	const locale = useLocale();
	return (
		<TableRow className="w-full text-xs md:text-base">
			<TableCell className="font-semibold">
				<div className="flex items-center gap-2">{expense.description}</div>
			</TableCell>
			<TableCell>
				<span className="text-slate-700">
					{formatDate(expense.date, locale)}
				</span>
			</TableCell>
			<TableCell className="italic">
				{expense.username ?? t("formerFlatmate")}
			</TableCell>
			<TableCell>{formatAmount(expense.amount, currency, locale)}</TableCell>
		</TableRow>
	);
};

const ExpenseList: React.FC<ExpenseListProps> = ({ expenses, currency }) => {
	const t = useTranslations("budget.list");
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
								<ExpenseRow
									key={expense.id}
									expense={expense}
									currency={currency}
								/>
							))}
						</TableBody>
					</Table>
				)}
			</CardContent>
		</Card>
	);
};

export default ExpenseList;
