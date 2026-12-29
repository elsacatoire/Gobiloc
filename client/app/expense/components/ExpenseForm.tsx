"use client";

import { handleError } from "@/api/handleError";
import { createExpense } from "@/api/services/budgetService";
import ErrorMessage from "@/app/components/customsComponents/common/ErrorMessage";
import { Button } from "@/app/components/ui/button";
import { Card, CardContent } from "@/app/components/ui/card";
import { Input } from "@/app/components/ui/input";
import type { ErrorKey } from "@/i18n/errors";
import type { ExpenseDTO, ExpenseType } from "@/types/ExpenseType";
import { useAuth } from "@/utils/auth/useAuth";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import type React from "react";
import { useState } from "react";

type ExpenseFormProps = {
	budgetId: number;
	// The currency of the budget (ISO 4217 code).
	currency: string;
	onExpenseAdded: (expense: ExpenseType) => void;
};

const ExpenseForm: React.FC<ExpenseFormProps> = ({
	budgetId,
	currency,
	onExpenseAdded,
}) => {
	const t = useTranslations("budget.form");
	const [title, setTitle] = useState("");
	const [amount, setAmount] = useState("");
	const [date, setDate] = useState("");
	const { user } = useAuth();

	const [error, setError] = useState<ErrorKey | null>(null);
	const [isSaving, setSaving] = useState(false);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (isSaving) return;
		setError(null);

		const value = Number.parseFloat(amount);
		if (!user?.user_id || !title.trim() || !date || !(value > 0)) {
			setError("expenseInvalid");
			return;
		}

		const newExpense: ExpenseDTO = {
			description: title.trim(),
			amount: value,
			date: new Date(date).toISOString(),
			user: user.user_id,
		};
		setSaving(true);
		try {
			onExpenseAdded(await createExpense(newExpense, budgetId));
		} catch (error) {
			// The fields are kept, so the user can try again.
			setError(handleError(error));
			setSaving(false);
			return;
		}
		setSaving(false);
		setTitle("");
		setAmount("");
		setDate("");
	};

	return (
		<Card className="min-w-fit max-h-fit">
			<CardContent className="flex flex-col gap-2 p-3">
				<h1 className="font-bold">{t("title")}</h1>
				<form onSubmit={handleSubmit} className="flex gap-2">
					<div className="w-full flex flex-col gap-2">
						<Input
							type="text"
							placeholder={t("descriptionPlaceholder")}
							aria-label={t("descriptionLabel")}
							value={title}
							onChange={(e) => setTitle(e.target.value)}
							required
						/>
						<div className="flex gap-1">
							<Input
								type="number"
								aria-label={t("amountLabel", { currency })}
								min="0.01"
								step="0.01"
								placeholder={t("amountPlaceholder")}
								value={amount}
								onChange={(e) => setAmount(e.target.value)}
								required
							/>
							<Input
								data-testid="Date"
								aria-label={t("dateLabel")}
								type="date"
								value={date}
								onChange={(e) => setDate(e.target.value)}
								required
							/>
						</div>
					</div>
					<div className="flex mt-auto self-end">
						<Button
							data-testid="add-expense-button"
							aria-label={t("submit")}
							type="submit"
							size="icon"
							disabled={isSaving}
						>
							<Plus className="h-4 w-4" />
						</Button>
					</div>
				</form>
				<ErrorMessage error={error} />
			</CardContent>
		</Card>
	);
};

export default ExpenseForm;
