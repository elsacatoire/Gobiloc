"use client";

import { createBudget } from "@/api/services/budgetService";
import ErrorMessage from "@/app/components/common/ErrorMessage";
import FieldHint from "@/app/components/common/FieldHint";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { AppError } from "@/i18n/errors";
import type { BudgetType } from "@/types/BudgetType";
import {
	type Currency,
	currencies,
	currencyName,
	defaultCurrency,
} from "@/utils/currency";
import { useSubmit } from "@/utils/useSubmit";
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
	const locale = useLocale();
	const id = useId();
	const [name, setName] = useState("");
	const [currency, setCurrency] = useState<Currency>(defaultCurrency);

	const { submit, isSending, error } = useSubmit({
		read: () => {
			if (!name.trim()) throw new AppError("budgetNameRequired");
			return name.trim();
		},
		send: async (budgetName) =>
			onCreated(await createBudget(budgetName, currency)),
	});

	return (
		<form
			onSubmit={submit}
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
			<FieldHint id={`${id}-hint`}>{t("hint")}</FieldHint>
			<ErrorMessage error={error} />
			<div className="flex flex-wrap gap-2">
				<Button type="submit" disabled={isSending}>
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
