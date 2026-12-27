"use client";

import { getFlatmatesBalance } from "@/api/services/budgetService";
import { Card, CardContent } from "@/app/components/ui/card";
import type { FlatmateBalanceType } from "@/types/BudgetType";
import type { ExpenseType } from "@/types/ExpenseType";
import { computeBalance } from "@/utils/balance";
import { useTranslations } from "next-intl";
import type React from "react";
import { useEffect, useState } from "react";

type ExpenseSummaryProps = {
	expenses: ExpenseType[];
};

const FlatmatesBalance: React.FC<ExpenseSummaryProps> = ({ expenses }) => {
	const t = useTranslations("budget.balance");
	const [flatmates, setFlatmates] = useState<FlatmateBalanceType[]>([]);
	const { rows, total, average } = computeBalance(flatmates);

	useEffect(() => {
		if (!expenses || !expenses.length) {
			return;
		}
		const fetchFlatmatesBalance = async () => {
			try {
				const response = await getFlatmatesBalance();
				setFlatmates(response);
			} catch (error) {
				console.error(error);
			}
		};
		fetchFlatmatesBalance();
	}, [expenses]); // Used to update the balance when a new expense is added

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
								<td className="border px-4 py-2">{row.paid.toFixed(2)} €</td>
								<td className="border px-4 py-2">{row.balance.toFixed(2)} €</td>
							</tr>
						))}
					</tbody>
					<tfoot>
						<tr>
							<td className="px-4 py-2 font-bold">{t("total")}</td>
							<td className="px-4 py-2 font-bold">{total.toFixed(2)} €</td>
							<td className="px-4 py-2 font-bold">
								{t("average", { amount: `${average.toFixed(2)} €` })}
							</td>
						</tr>
					</tfoot>
				</table>
			</CardContent>
		</Card>
	);
};

export default FlatmatesBalance;
