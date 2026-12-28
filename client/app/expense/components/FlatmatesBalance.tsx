"use client";

import { getFlatmatesBalance } from "@/api/services/budgetService";
import { Card, CardContent } from "@/app/components/ui/card";
import type { FlatmateBalanceType } from "@/types/BudgetType";
import type { ExpenseType } from "@/types/ExpenseType";
import { computeBalance } from "@/utils/balance";
import { formatAmount } from "@/utils/currency";
import { useLocale, useTranslations } from "next-intl";
import type React from "react";
import { useEffect, useState } from "react";

type FlatmatesBalanceProps = {
	budgetId: number;
	// The expenses of this budget: the balance never counts another budget.
	expenses: ExpenseType[];
	// The currency of the budget (ISO 4217 code).
	currency: string;
};

const FlatmatesBalance: React.FC<FlatmatesBalanceProps> = ({
	budgetId,
	expenses,
	currency,
}) => {
	const t = useTranslations("budget.balance");
	const locale = useLocale();
	const amount = (value: number) => formatAmount(value, currency, locale);
	const [flatmates, setFlatmates] = useState<FlatmateBalanceType[]>([]);
	const { rows, total, average } = computeBalance(flatmates);

	useEffect(() => {
		if (!expenses || !expenses.length) {
			return;
		}
		const fetchFlatmatesBalance = async () => {
			try {
				const response = await getFlatmatesBalance(budgetId);
				setFlatmates(response);
			} catch (error) {
				console.error(error);
			}
		};
		fetchFlatmatesBalance();
	}, [expenses, budgetId]); // Used to update the balance when a new expense is added

	return (
		<Card>
			<CardContent className="p-3">
				<h1 className="font-bold">{t("title")}</h1>
				<table className="w-full text-left table-auto text-xs md:text-base">
					<thead>
						<tr>
							<th className="px-4 py-2">{t("flatmate")}</th>
							<th className="px-4 py-2">{t("paid")}</th>
							<th className="px-4 py-2">{t("balance")}</th>
						</tr>
					</thead>
					<tbody>
						{rows.map((row) => (
							<tr key={row.id}>
								<td className="border px-4 py-2">{row.username}</td>
								<td className="border px-4 py-2">{amount(row.paid)}</td>
								<td className="border px-4 py-2">{amount(row.balance)}</td>
							</tr>
						))}
					</tbody>
					<tfoot>
						<tr>
							<td className="px-4 py-2 font-bold">{t("total")}</td>
							<td className="px-4 py-2 font-bold">{amount(total)}</td>
							<td className="px-4 py-2 font-bold">
								{t("average", { amount: amount(average) })}
							</td>
						</tr>
					</tfoot>
				</table>
			</CardContent>
		</Card>
	);
};

export default FlatmatesBalance;
