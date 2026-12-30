"use client";

import AppDialogContent from "@/app/components/common/AppDialogContent";
import { Button } from "@/app/components/ui/button";
import {
	Dialog,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/app/components/ui/dialog";
import type { Repayment } from "@/types/repayment";
import type { Transfer } from "@/utils/balance";
import { formatAmount } from "@/utils/currency";
import { useLocale, useTranslations } from "next-intl";
import { useId, useState } from "react";
import RepaymentForm from "./RepaymentForm";

type SettleUpProps = {
	budgetId: number;
	currency: string;
	transfers: Transfer[];
	onRepaymentAdded: (repayment: Repayment) => void;
};

// Who owes whom, with a button to record that it was paid.
const SettleUp = ({
	budgetId,
	currency,
	transfers,
	onRepaymentAdded,
}: SettleUpProps) => {
	const t = useTranslations("budget.balance");
	const locale = useLocale();
	const id = useId();
	const [paying, setPaying] = useState<Transfer | null>(null);
	const sentence = ({ from, to, amount }: Transfer) =>
		t("transfer", {
			from: from.username,
			to: to.username,
			amount: formatAmount(amount, currency, locale),
		});

	const handleRecorded = (repayment: Repayment) => {
		setPaying(null);
		onRepaymentAdded(repayment);
	};

	return (
		<section aria-labelledby={id} className="mt-3">
			<h3 id={id} className="font-semibold">
				{t("settleTitle")}
			</h3>
			{transfers.length === 0 ? (
				<p className="text-sm">{t("settled")}</p>
			) : (
				<ul className="flex flex-col gap-2 text-sm">
					{transfers.map((transfer) => (
						<li
							key={`${transfer.from.id}-${transfer.to.id}`}
							className="flex flex-wrap items-center justify-between gap-2"
						>
							<span>{sentence(transfer)}</span>
							<Button
								variant="outline"
								size="sm"
								aria-label={t("markAsPaidLabel", {
									transfer: sentence(transfer),
								})}
								onClick={() => setPaying(transfer)}
							>
								{t("markAsPaid")}
							</Button>
						</li>
					))}
				</ul>
			)}
			<Dialog
				open={paying !== null}
				onOpenChange={(isOpen) => !isOpen && setPaying(null)}
			>
				{paying && (
					<AppDialogContent className="sm:max-w-[425px]">
						<DialogHeader>
							<DialogTitle>{t("repaymentTitle")}</DialogTitle>
							<DialogDescription>{sentence(paying)}</DialogDescription>
						</DialogHeader>
						<RepaymentForm
							budgetId={budgetId}
							currency={currency}
							transfer={paying}
							onRecorded={handleRecorded}
						/>
					</AppDialogContent>
				)}
			</Dialog>
		</section>
	);
};

export default SettleUp;
