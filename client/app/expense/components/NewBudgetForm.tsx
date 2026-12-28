"use client";

import { handleError } from "@/api/handleError";
import { createBudget } from "@/api/services/budgetService";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import type { ErrorKey } from "@/i18n/errors";
import type { BudgetType } from "@/types/BudgetType";
import {
	type Currency,
	currencies,
	currencyName,
	defaultCurrency,
} from "@/utils/currency";
import { useLocale, useTranslations } from "next-intl";
import type React from "react";
import { useId, useState } from "react";

type NewBudgetFormProps = {
	onCreated: (budget: BudgetType) => void;
	onCancel: () => void;
};

// Opens an additional budget: a name and a currency of its own.
const NewBudgetForm: React.FC<NewBudgetFormProps> = ({
	onCreated,
	onCancel,
}) => {
	const t = useTranslations("budget.create");
	const tErrors = useTranslations("errors");
	const locale = useLocale();
	const id = useId();
	const [name, setName] = useState("");
	const [currency, setCurrency] = useState<Currency>(defaultCurrency);
	const [isSaving, setSaving] = useState(false);
	const [error, setError] = useState<ErrorKey | null>(null);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);
		if (!name.trim()) {
			setError("budgetNameRequired");
			return;
		}
		setSaving(true);
		try {
			onCreated(await createBudget(name.trim(), currency));
		} catch (e) {
			// The fields are kept, so the user can try again.
			setError(handleError(e));
			setSaving(false);
		}
	};

	return (
		<form
			onSubmit={handleSubmit}
			aria-labelledby={`${id}-title`}
			className="flex flex-col gap-2 border-t border-slate-300 pt-2"
		>
			<h2 id={`${id}-title`} className="font-bold">
				{t("title")}
			</h2>
			<label htmlFor={`${id}-name`} className="font-semibold">
				{t("nameLabel")}
			</label>
			<Input
				id={`${id}-name`}
				type="text"
				value={name}
				maxLength={100}
				onChange={(e) => setName(e.target.value)}
			/>
			<label htmlFor={`${id}-currency`} className="font-semibold">
				{t("currencyLabel")}
			</label>
			<select
				id={`${id}-currency`}
				value={currency}
				aria-describedby={`${id}-hint`}
				className="w-full rounded border border-slate-500 bg-white px-2 py-2 text-gray-800"
				onChange={(e) => setCurrency(e.target.value as Currency)}
			>
				{currencies.map((code) => (
					<option key={code} value={code}>
						{t("currencyOption", { code, name: currencyName(code, locale) })}
					</option>
				))}
			</select>
			<p id={`${id}-hint`} className="text-slate-700">
				{t("hint")}
			</p>
			{error && (
				<p className="text-red-700" role="alert">
					{tErrors(error)}
				</p>
			)}
			<div className="flex flex-wrap gap-2">
				<Button type="submit" disabled={isSaving}>
					{t("submit")}
				</Button>
				<Button type="button" variant="outline" onClick={onCancel}>
					{t("cancel")}
				</Button>
			</div>
		</form>
	);
};

export default NewBudgetForm;
