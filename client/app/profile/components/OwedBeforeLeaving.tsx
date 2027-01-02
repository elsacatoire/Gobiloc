"use client";

import type { Budget } from "@/types/budget";
import type { Flat } from "@/types/flat";
import { computeBalance, settleUp } from "@/utils/balance";
import { formatAmount } from "@/utils/currency";
import { useFormerNames } from "@/utils/useFormerNames";
import { useLocale, useTranslations } from "next-intl";

type OwedBeforeLeavingProps = {
	userId: number;
	// Null when they could not be read.
	accounts: { flat: Flat; budgets: Budget[] } | null;
};

// What the user still owes, and is still owed, in each budget of the flat.
const OwedBeforeLeaving = ({ userId, accounts }: OwedBeforeLeavingProps) => {
	const t = useTranslations("profile.owed");
	const locale = useLocale();
	const withNames = useFormerNames();
	if (!accounts) return <p>{t("unknown")}</p>;

	const { flat, budgets } = accounts;
	const lines = budgets.flatMap((budget) => {
		const { rows } = computeBalance(
			flat.users,
			budget.expenses,
			budget.repayments,
			withNames(budget.former_flatmates).formerFlatmates,
		);
		return settleUp(rows)
			.filter(({ from, to }) => from.id === userId || to.id === userId)
			.map(({ from, to, amount }) => {
				const money = formatAmount(amount, budget.currency, locale);
				const line =
					from.id === userId
						? t("owe", { amount: money, name: to.username })
						: t("owed", { amount: money, name: from.username });
				return {
					key: `${budget.id}-${from.id}-${to.id}`,
					text:
						budgets.length > 1
							? t("inBudget", { budget: budget.name, line })
							: line,
				};
			});
	});
	if (lines.length === 0) return <p>{t("nothing")}</p>;

	return (
		<>
			<p className="font-semibold text-foreground">{t("title")}</p>
			<ul className="flex flex-col gap-1 text-foreground">
				{lines.map(({ key, text }) => (
					<li key={key}>{text}</li>
				))}
			</ul>
			<p>{flat.users.length > 1 ? t("stays") : t("lost")}</p>
		</>
	);
};

export default OwedBeforeLeaving;
