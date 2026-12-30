"use client";

import { handleError } from "@/api/handleError";
import { flatshareQuery } from "@/api/queries";
import ErrorMessage from "@/app/components/common/ErrorMessage";
import SectionTitle from "@/app/components/common/SectionTitle";
import { Card, CardContent } from "@/app/components/ui/card";
import type { ExpenseType } from "@/types/ExpenseType";
import { useAuth } from "@/utils/auth/useAuth";
import { computeBalance, settleUp } from "@/utils/balance";
import { formatAmount } from "@/utils/currency";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import type React from "react";
import { useId } from "react";

type FlatmatesBalanceProps = {
	// The expenses of one budget: the balance never counts another one.
	expenses: ExpenseType[];
	// The currency of the budget (ISO 4217 code).
	currency: string;
};

const FlatmatesBalance: React.FC<FlatmatesBalanceProps> = ({
	expenses,
	currency,
}) => {
	const t = useTranslations("budget.balance");
	const locale = useLocale();
	const id = useId();
	const amount = (value: number) => formatAmount(value, currency, locale);
	const { user } = useAuth();
	const { data: flat, error } = useQuery({
		...flatshareQuery(user?.flat_id),
		enabled: expenses.length > 0,
	});
	const { rows, total, average } = computeBalance(
		expenses.length > 0 && flat ? flat.users : [],
		expenses,
	);
	const transfers = settleUp(rows);

	return (
		<Card>
			<CardContent className="p-3">
				<SectionTitle>{t("title")}</SectionTitle>
				<ErrorMessage error={error && handleError(error)} />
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
				{rows.length > 1 && (
					<section aria-labelledby={`${id}-settle`} className="mt-3">
						<h3 id={`${id}-settle`} className="font-semibold">
							{t("settleTitle")}
						</h3>
						{transfers.length === 0 ? (
							<p className="text-sm">{t("settled")}</p>
						) : (
							<ul className="text-sm">
								{transfers.map((transfer) => (
									<li key={`${transfer.from}-${transfer.to}`}>
										{t("transfer", {
											from: transfer.from,
											to: transfer.to,
											amount: amount(transfer.amount),
										})}
									</li>
								))}
							</ul>
						)}
					</section>
				)}
			</CardContent>
		</Card>
	);
};

export default FlatmatesBalance;
