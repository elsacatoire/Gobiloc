"use client";

import { handleError } from "@/api/handleError";
import { deleteBudget, renameBudget } from "@/api/services/budgetService";
import ErrorMessage from "@/app/components/common/ErrorMessage";
import FieldHint from "@/app/components/common/FieldHint";
import InlineEdit from "@/app/components/common/InlineEdit";
import Select from "@/app/components/common/Select";
import { Button } from "@/app/components/ui/button";
import { Card, CardContent } from "@/app/components/ui/card";
import { useConfirm } from "@/context/ConfirmProvider";
import type { ErrorKey } from "@/i18n/errors";
import type { Budget } from "@/types/budget";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import NewBudgetForm from "./NewBudgetForm";

type BudgetPickerProps = {
	// The main one first.
	budgets: Budget[];
	selected: Budget;
	onSelect: (budgetId: number) => void;
	onCreated: (budget: Budget) => void;
	onRenamed: (budget: Budget) => void;
	onDeleted: (budgetId: number) => void;
};

// The API never deletes the main budget, nor one that has expenses or
// repayments.
const BudgetPicker = ({
	budgets,
	selected,
	onSelect,
	onCreated,
	onRenamed,
	onDeleted,
}: BudgetPickerProps) => {
	const t = useTranslations("budget.picker");
	const confirm = useConfirm();
	const tConfirm = useTranslations("common.confirm");
	const id = useId();
	const [isCreating, setIsCreating] = useState(false);
	const [isRenaming, setIsRenaming] = useState(false);
	const [isDeleting, setIsDeleting] = useState(false);
	const [error, setError] = useState<ErrorKey | null>(null);
	const expenseCount = selected.expenses.length;
	const isUsed = expenseCount > 0 || selected.repayments.length > 0;
	let hint: string | null = null;
	if (selected.is_main) {
		hint = t("mainHint");
	} else if (expenseCount > 0) {
		hint = t("hasExpensesHint", { count: expenseCount });
	} else if (isUsed) {
		hint = t("hasRepaymentsHint");
	}

	const select = (budgetId: number) => {
		setError(null);
		setIsRenaming(false);
		onSelect(budgetId);
	};

	const created = (budget: Budget) => {
		setIsCreating(false);
		setError(null);
		onCreated(budget);
	};

	const remove = async () => {
		if (
			!(await confirm({
				title: t("deleteConfirm.title", { name: selected.name }),
				text: t("deleteConfirm.text"),
				action: tConfirm("delete"),
			}))
		) {
			return;
		}
		setError(null);
		setIsDeleting(true);
		try {
			await deleteBudget(selected.id);
			onDeleted(selected.id);
		} catch (e) {
			setError(handleError(e));
		}
		setIsDeleting(false);
	};

	return (
		<Card>
			<CardContent className="flex flex-col gap-2 p-3 text-sm">
				<div className="flex flex-col gap-1">
					<label htmlFor={id} className="font-semibold">
						{t("label")}
					</label>
					<Select
						id={id}
						value={selected.id}
						aria-describedby={hint ? `${id}-hint` : undefined}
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
					</Select>
				</div>
				{hint && <FieldHint id={`${id}-hint`}>{hint}</FieldHint>}
				{isRenaming && (
					<InlineEdit
						key={selected.id}
						label={t("nameLabel")}
						value={selected.name}
						maxLength={100}
						onSave={async (name) =>
							onRenamed(await renameBudget(selected.id, name))
						}
						onClose={() => setIsRenaming(false)}
					/>
				)}
				<div className="flex flex-wrap gap-2">
					{!isRenaming && (
						<Button
							type="button"
							variant="outline"
							onClick={() => setIsRenaming(true)}
						>
							{t("rename")}
						</Button>
					)}
					{!isCreating && (
						<Button
							type="button"
							variant="outline"
							onClick={() => setIsCreating(true)}
						>
							{t("create")}
						</Button>
					)}
					{!selected.is_main && !isUsed && (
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
				<ErrorMessage error={error} />
				{isCreating && (
					<NewBudgetForm
						onCreated={created}
						onCancel={() => setIsCreating(false)}
					/>
				)}
			</CardContent>
		</Card>
	);
};

export default BudgetPicker;
