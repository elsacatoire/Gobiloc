"use client";

import { handleError } from "@/api/handleError";
import ErrorMessage from "@/app/components/common/ErrorMessage";
import SectionTitle from "@/app/components/common/SectionTitle";
import { Button } from "@/app/components/ui/button";
import { Card, CardContent } from "@/app/components/ui/card";
import { useConfirm } from "@/context/ConfirmProvider";
import type { ErrorKey } from "@/i18n/errors";
import type { FormerFlatmate } from "@/types/budget";
import type { Repayment } from "@/types/repayment";
import { formatAmount } from "@/utils/currency";
import { formatDate } from "@/utils/formatDate";
import { useFormerNames } from "@/utils/useFormerNames";
import { Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

type RepaymentListProps = {
	repayments: Repayment[];
	formerFlatmates: FormerFlatmate[];
	currency: string;
	// Deletes the repayment for the whole flat; fails when the API refuses.
	onDelete: (repaymentId: number) => Promise<void>;
};

const RepaymentList = ({
	repayments,
	formerFlatmates,
	currency,
	onDelete,
}: RepaymentListProps) => {
	const t = useTranslations("budget.repayments");
	const { nameOf } = useFormerNames()(formerFlatmates);
	const tConfirm = useTranslations("common.confirm");
	const confirm = useConfirm();
	const locale = useLocale();
	const [deletingId, setDeletingId] = useState<number | null>(null);
	const [error, setError] = useState<ErrorKey | null>(null);
	const latestFirst = [...repayments].sort(
		(a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
	);
	const values = (repayment: Repayment) => ({
		payer: nameOf(repayment.payer, repayment.payer_username),
		receiver: nameOf(repayment.receiver, repayment.receiver_username),
		amount: formatAmount(repayment.amount, currency, locale),
	});

	const remove = async (repayment: Repayment) => {
		if (
			!(await confirm({
				title: t("deleteConfirm.title", values(repayment)),
				text: t("deleteConfirm.text"),
				action: tConfirm("delete"),
			}))
		)
			return;
		setError(null);
		setDeletingId(repayment.id);
		try {
			await onDelete(repayment.id);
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
				<ul className="text-sm">
					{latestFirst.map((repayment) => (
						<li
							key={repayment.id}
							className="flex items-center justify-between gap-2"
						>
							<span>
								<span className="text-hint">
									{formatDate(repayment.date, locale)}
								</span>{" "}
								{t("line", values(repayment))}
							</span>
							<Button
								variant="ghost"
								size="icon"
								aria-label={t("deleteLabel", values(repayment))}
								disabled={deletingId === repayment.id}
								onClick={() => void remove(repayment)}
							>
								<Trash2
									aria-hidden="true"
									className="h-4 w-4 text-destructive"
								/>
							</Button>
						</li>
					))}
				</ul>
			</CardContent>
		</Card>
	);
};

export default RepaymentList;
