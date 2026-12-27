"use client";

import { handleError } from "@/api/handleError";
import { updateBudgetCurrency } from "@/api/services/budgetService";
import { Card, CardContent } from "@/app/components/ui/card";
import type { ErrorKey } from "@/i18n/errors";
import { type Currency, currencies, currencyName } from "@/utils/currency";
import { useLocale, useTranslations } from "next-intl";
import type React from "react";
import { useId, useState } from "react";

type BudgetCurrencyProps = {
	budgetId: number;
	// The currency of the budget (ISO 4217 code).
	currency: string;
	// The currency is locked once the budget has an expense.
	hasExpenses: boolean;
	onCurrencyChanged: (currency: string) => void;
};

// The currency of the budget. It can be changed while the budget has no
// expense; after the first one it is shown as fixed (the API refuses a change).
const BudgetCurrency: React.FC<BudgetCurrencyProps> = ({
	budgetId,
	currency,
	hasExpenses,
	onCurrencyChanged,
}) => {
	const t = useTranslations("budget.currency");
	const tErrors = useTranslations("errors");
	const locale = useLocale();
	const id = useId();
	const [isSaving, setSaving] = useState(false);
	const [error, setError] = useState<ErrorKey | null>(null);

	const change = async (next: Currency) => {
		setError(null);
		setSaving(true);
		try {
			const saved = await updateBudgetCurrency(budgetId, next);
			onCurrencyChanged(saved.currency);
		} catch (e) {
			setError(handleError(e));
		} finally {
			setSaving(false);
		}
	};

	return (
		<Card>
			<CardContent className="flex flex-col gap-1 p-3 text-sm">
				{hasExpenses ? (
					<>
						<p className="font-semibold">
							{t("fixed", {
								code: currency,
								name: currencyName(currency, locale),
							})}
						</p>
						<p className="text-slate-700">{t("fixedHint")}</p>
					</>
				) : (
					<>
						<div className="flex flex-wrap items-center gap-2">
							<label htmlFor={id} className="font-semibold">
								{t("label")}
							</label>
							<select
								id={id}
								value={currency}
								disabled={isSaving}
								aria-describedby={`${id}-hint`}
								className="rounded border border-slate-500 bg-white px-2 py-1 text-gray-800"
								onChange={(e) => change(e.target.value as Currency)}
							>
								{currencies.map((code) => (
									<option key={code} value={code}>
										{t("option", { code, name: currencyName(code, locale) })}
									</option>
								))}
							</select>
						</div>
						<p id={`${id}-hint`} className="text-slate-700">
							{t("editableHint")}
						</p>
					</>
				)}
				{error && (
					<p className="text-red-500" role="alert">
						{tErrors(error)}
					</p>
				)}
			</CardContent>
		</Card>
	);
};

export default BudgetCurrency;
