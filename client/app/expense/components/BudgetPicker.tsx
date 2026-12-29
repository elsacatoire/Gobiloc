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
	onRenamed: (budget: BudgetType) => void;
	onDeleted: (budgetId: number) => void;
};

// Which budget of the flat the page shows, with the ways to rename it, to open
// an additional budget and to delete one. The main budget is never deleted, and
// a budget that has expenses neither (the API refuses both).
const BudgetPicker: React.FC<BudgetPickerProps> = ({
	budgets,
	selected,
	onSelect,
	onCreated,
	onRenamed,
	onDeleted,
}) => {
	const t = useTranslations("budget.picker");
	const confirm = useConfirm();
	const tConfirm = useTranslations("common.confirm");
	const id = useId();
	const [isCreating, setCreating] = useState(false);
	const [isRenaming, setRenaming] = useState(false);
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
		setRenaming(false);
		onSelect(budgetId);
	};

	const created = (budget: BudgetType) => {
		setCreating(false);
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
		setDeleting(true);
		try {
			await deleteBudget(selected.id);
			onDeleted(selected.id);
		} catch (e) {
			setError(handleError(e));
		}
		setDeleting(false);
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
						onClose={() => setRenaming(false)}
					/>
				)}
				<div className="flex flex-wrap gap-2">
					{!isRenaming && (
						<Button
							type="button"
							variant="outline"
							onClick={() => setRenaming(true)}
						>
							{t("rename")}
						</Button>
					)}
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
				<ErrorMessage error={error} />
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
