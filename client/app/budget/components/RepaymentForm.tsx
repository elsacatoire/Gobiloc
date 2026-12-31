"use client";

import { createRepayment } from "@/api/services/budgetService";
import ErrorMessage from "@/app/components/common/ErrorMessage";
import FieldHint from "@/app/components/common/FieldHint";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { Label } from "@/app/components/ui/label";
import { AppError } from "@/i18n/errors";
import type { Repayment, RepaymentDTO } from "@/types/repayment";
import type { Transfer } from "@/utils/balance";
import { todayForInput } from "@/utils/formatDate";
import { useSubmit } from "@/utils/useSubmit";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";

type RepaymentFormProps = {
	budgetId: number;
	currency: string;
	// What is owed: the form opens with it filled in.
	transfer: Transfer;
	onRecorded: (repayment: Repayment) => void;
};

const RepaymentForm = ({
	budgetId,
	currency,
	transfer,
	onRecorded,
}: RepaymentFormProps) => {
	const t = useTranslations("budget.repaymentForm");
	const id = useId();
	const [amount, setAmount] = useState(transfer.amount.toFixed(2));
	const [date, setDate] = useState(todayForInput);

	const { submit, isSending, error } = useSubmit({
		read: (): RepaymentDTO => {
			const value = Number.parseFloat(amount);
			if (!date || !(value > 0)) throw new AppError("repaymentInvalid");
			return {
				payer: transfer.from.id,
				receiver: transfer.to.id,
				amount: value,
				date: new Date(date).toISOString(),
			};
		},
		send: async (repayment) =>
			onRecorded(await createRepayment(repayment, budgetId)),
	});

	return (
		<form onSubmit={submit} className="flex flex-col gap-2" noValidate>
			<Label htmlFor={`${id}-amount`}>{t("amountLabel", { currency })}</Label>
			<Input
				id={`${id}-amount`}
				type="number"
				min="0.01"
				step="0.01"
				value={amount}
				aria-describedby={`${id}-hint`}
				onChange={(e) => setAmount(e.target.value)}
			/>
			<FieldHint id={`${id}-hint`}>{t("amountHint")}</FieldHint>
			<Label htmlFor={`${id}-date`}>{t("dateLabel")}</Label>
			<Input
				id={`${id}-date`}
				type="date"
				value={date}
				onChange={(e) => setDate(e.target.value)}
			/>
			<ErrorMessage error={error} />
			<div className="flex justify-end">
				<Button type="submit" disabled={isSending}>
					{t("submit")}
				</Button>
			</div>
		</form>
	);
};

export default RepaymentForm;
