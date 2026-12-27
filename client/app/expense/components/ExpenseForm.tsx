"use client";

import { handleError } from "@/api/handleError";
import { createExpense } from "@/api/services/budgetService";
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
	const tErrors = useTranslations("errors");
	const [title, setTitle] = useState("");
	const [amount, setAmount] = useState("");
	const [date, setDate] = useState("");
	const { curentUserId } = useAuth();

	const [error, setError] = useState<ErrorKey | null>(null);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);

		const value = Number.parseFloat(amount);
		if (!curentUserId || !title.trim() || !date || !(value > 0)) {
			setError("expenseInvalid");
			return;
		}

		const newExpense: ExpenseDTO = {
			description: title.trim(),
			amount: value,
			date: new Date(date),
			user: curentUserId,
			budget: budgetId,
		};
		try {
			onExpenseAdded(await createExpense(newExpense, budgetId));
		} catch (error) {
			// The fields are kept, so the user can try again.
			setError(handleError(error));
			return;
		}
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
						>
							<Plus className="h-4 w-4" />
						</Button>
					</div>
				</form>
				{error && (
					<p className="text-red-700 text-sm" role="alert">
						{tErrors(error)}
					</p>
				)}
			</CardContent>
		</Card>
	);
};

export default ExpenseForm;
