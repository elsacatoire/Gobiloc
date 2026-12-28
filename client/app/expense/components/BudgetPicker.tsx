"use client";

import { handleError } from "@/api/handleError";
import { deleteBudget } from "@/api/services/budgetService";
import { Button } from "@/app/components/ui/button";
import { Card, CardContent } from "@/app/components/ui/card";
import type { ErrorKey } from "@/i18n/errors";
import type { BudgetType } from "@/types/BudgetType";
import { useTranslations } from "next-intl";
import type React from "react";
import { useId, useState } from "react";
import NewBudgetForm from "./NewBudgetForm";

type BudgetPickerProps = {
	// The budgets of the flat, the main one first.
	budgets: BudgetType[];
	// The budget shown on the page.
	selected: BudgetType;
	onSelect: (budgetId: number) => void;
	onCreated: (budget: BudgetType) => void;
	onDeleted: (budgetId: number) => void;
};

// Which budget of the flat the page shows, with the ways to open an
// additional budget and to delete one. The main budget is never deleted, and
// a budget that has expenses neither (the API refuses both).
const BudgetPicker: React.FC<BudgetPickerProps> = ({
	budgets,
	selected,
	onSelect,
	onCreated,
	onDeleted,
}) => {
	const t = useTranslations("budget.picker");
	const tErrors = useTranslations("errors");
	const id = useId();
	const [isCreating, setCreating] = useState(false);
	const [isDeleting, setDeleting] = useState(false);
	const [error, setError] = useState<ErrorKey | null>(null);
	const expenseCount = selected.expenses.length;
	// Why the budget shown cannot be deleted, when it cannot.
	let hint: string | null = null;
	if (selected.is_main) {
		hint = t("mainHint");
	} else if (expenseCount > 0) {
		hint = t("hasExpensesHint", { count: expenseCount });
	}

	const select = (budgetId: number) => {
		setError(null);
		onSelect(budgetId);
	};

	const created = (budget: BudgetType) => {
		setCreating(false);
		setError(null);
		onCreated(budget);
	};

	const remove = async () => {
		if (!window.confirm(t("deleteConfirm", { name: selected.name }))) {
			return;
		}
		setError(null);
		setDeleting(true);
		try {
			await deleteBudget(selected.id);
			onDeleted(selected.id);
		} catch (e) {
			setError(handleError(e));
		} finally {
			setDeleting(false);
		}
	};

	return (
		<Card>
			<CardContent className="flex flex-col gap-2 p-3 text-sm">
				<div className="flex flex-col gap-1">
					<label htmlFor={id} className="font-semibold">
						{t("label")}
					</label>
					<select
						id={id}
						value={selected.id}
						aria-describedby={hint ? `${id}-hint` : undefined}
						className="w-full rounded border border-slate-500 bg-white px-2 py-2 text-gray-800"
						onChange={(e) => select(Number(e.target.value))}
					>
						{budgets.map((budget) => (
							<option key={budget.id} value={budget.id}>
								{t("option", {
									name: budget.name,
									currency: budget.currency,
									isMain: String(budget.is_main),
								})}
							</option>
						))}
					</select>
				</div>
				{hint && (
					<p id={`${id}-hint`} className="text-slate-700">
						{hint}
					</p>
				)}
				<div className="flex flex-wrap gap-2">
					{!isCreating && (
						<Button
							type="button"
							variant="outline"
							onClick={() => setCreating(true)}
						>
							{t("create")}
						</Button>
					)}
					{!selected.is_main && expenseCount === 0 && (
						<Button
							type="button"
							variant="destructive"
							disabled={isDeleting}
							onClick={remove}
						>
							{t("delete")}
						</Button>
					)}
				</div>
				{error && (
					<p className="text-red-700" role="alert">
						{tErrors(error)}
					</p>
				)}
				{isCreating && (
					<NewBudgetForm
						onCreated={created}
						onCancel={() => setCreating(false)}
					/>
				)}
			</CardContent>
		</Card>
	);
};

export default BudgetPicker;
