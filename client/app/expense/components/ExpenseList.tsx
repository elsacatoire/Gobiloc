"use client";

import { handleError } from "@/api/handleError";
import ErrorMessage from "@/app/components/common/ErrorMessage";
import SectionTitle from "@/app/components/common/SectionTitle";
import { Button } from "@/app/components/ui/button";
import { Card, CardContent } from "@/app/components/ui/card";
import {
	Table,
	TableBody,
	TableCell,
	TableRow,
} from "@/app/components/ui/table";
import { useConfirm } from "@/context/ConfirmProvider";
import { type Locale, formatLocales } from "@/i18n/config";
import type { ErrorKey } from "@/i18n/errors";
import type { ExpenseType } from "@/types/ExpenseType";
import { formatAmount } from "@/utils/currency";
import { formatDate } from "@/utils/formatDate";
import { Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type React from "react";
import { useState } from "react";

type ExpenseListProps = {
	expenses: ExpenseType[];
	// The currency of the budget (ISO 4217 code).
	currency: string;
	// Deletes the expense for the whole flat; fails when the API refuses.
	onDelete: (expenseId: number) => Promise<void>;
};

// A component of its own: a new expense renders its row, not all the others.
const ExpenseRow = ({
	expense,
	currency,
	isDeleting,
	onDelete,
}: {
	expense: ExpenseType;
	currency: string;
	isDeleting: boolean;
	onDelete: (expense: ExpenseType) => void;
}) => {
	const t = useTranslations("budget.list");
	const locale = useLocale();
	return (
		<TableRow className="w-full text-xs md:text-base [&_td]:px-1.5 md:[&_td]:px-2">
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
			<TableCell className="p-0 text-right">
				<Button
					variant="ghost"
					size="icon"
					aria-label={t("deleteLabel", { description: expense.description })}
					disabled={isDeleting}
					onClick={() => onDelete(expense)}
				>
					<Trash2 aria-hidden="true" className="h-4 w-4 text-destructive" />
				</Button>
			</TableCell>
		</TableRow>
	);
};

const ExpenseList: React.FC<ExpenseListProps> = ({
	expenses,
	currency,
	onDelete,
}) => {
	const t = useTranslations("budget.list");
	const confirm = useConfirm();
	const tConfirm = useTranslations("common.confirm");
	const locale = useLocale();
	const [deletingId, setDeletingId] = useState<number | null>(null);
	const [error, setError] = useState<ErrorKey | null>(null);
	const sortedExpenses = [...expenses].sort(
		(a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
	);

	const remove = async (expense: ExpenseType) => {
		if (
			!(await confirm({
				title: t("deleteConfirm.title", {
					description: expense.description,
					amount: formatAmount(expense.amount, currency, locale),
				}),
				text: t("deleteConfirm.text"),
				action: tConfirm("delete"),
			}))
		)
			return;
		setError(null);
		setDeletingId(expense.id);
		try {
			await onDelete(expense.id);
		} catch (failure) {
			setError(handleError(failure));
		}
		setDeletingId(null);
	};

	return (
		<Card>
			<CardContent className="p-3">
				<SectionTitle>{t("title")}</SectionTitle>
				<ErrorMessage error={error} />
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
									isDeleting={deletingId === expense.id}
									onDelete={remove}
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
