"use client";

import { handleError } from "@/api/handleError";
import { flatshareQuery } from "@/api/queries";
import ErrorMessage from "@/app/components/common/ErrorMessage";
import SectionTitle from "@/app/components/common/SectionTitle";
import { Card, CardContent } from "@/app/components/ui/card";
import type { Budget } from "@/types/budget";
import type { Repayment } from "@/types/repayment";
import { useAuth } from "@/utils/auth/useAuth";
import { computeBalance, settleUp } from "@/utils/balance";
import { formatAmount } from "@/utils/currency";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import SettleUp from "./SettleUp";

type FlatmatesBalanceProps = {
	budget: Budget;
	onRepaymentAdded: (repayment: Repayment) => void;
};

const FlatmatesBalance = ({
	budget,
	onRepaymentAdded,
}: FlatmatesBalanceProps) => {
	const { expenses, repayments, former_flatmates, currency } = budget;
	const isUsed = expenses.length > 0 || repayments.length > 0;
	const t = useTranslations("budget.balance");
	const locale = useLocale();
	const amount = (value: number) => formatAmount(value, currency, locale);
	const { user } = useAuth();
	const { data: flat, error } = useQuery({
		...flatshareQuery(user?.flat_id),
		enabled: isUsed,
	});
	// Numbered when several accounts have been deleted: they are not the same person.
	const nameless = former_flatmates.filter(({ username }) => username === null);
	const formerFlatmates = former_flatmates.map((person) => ({
		id: person.id,
		username:
			person.username !== null
				? t("formerFlatmate", { name: person.username })
				: nameless.length > 1
					? t("namelessNumbered", { number: nameless.indexOf(person) + 1 })
					: t("nameless"),
	}));
	const { rows, total, average } = computeBalance(
		isUsed && flat ? flat.users : [],
		expenses,
		repayments,
		flat ? formerFlatmates : [],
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
								{average !== null && t("average", { amount: amount(average) })}
							</td>
						</tr>
					</tfoot>
				</table>
				{rows.length > 1 && (
					<SettleUp
						budgetId={budget.id}
						currency={currency}
						transfers={transfers}
						onRepaymentAdded={onRepaymentAdded}
					/>
				)}
			</CardContent>
		</Card>
	);
};

export default FlatmatesBalance;
