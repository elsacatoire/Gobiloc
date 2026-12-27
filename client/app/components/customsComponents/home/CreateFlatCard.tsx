"use client";

import { handleError } from "@/api/handleError";
import { createFlat } from "@/api/services/flatService";
import type { ErrorKey } from "@/i18n/errors";
import { useAuth } from "@/utils/auth/useAuth";
import {
	type Currency,
	currencies,
	currencyName,
	defaultCurrency,
} from "@/utils/currency";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "../../ui/button";
import { Card, CardContent, CardHeader } from "../../ui/card";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";

// Form shown to a user who has no flat yet: creates the flat, then refreshes
// the user so that the rest of the app sees the new flat id. The budget of the
// flat is opened with it, so its currency is chosen here, with a notice: it
// can be changed until the first expense, not after.
const CreateFlatCard: React.FC = () => {
	const t = useTranslations("home.createFlat");
	const tCommon = useTranslations("common");
	const tErrors = useTranslations("errors");
	const locale = useLocale();
	const { refreshUserData } = useAuth();
	const [currency, setCurrency] = useState<Currency>(defaultCurrency);
	const [name, setName] = useState("");
	const [description, setDescription] = useState("");
	const [error, setError] = useState<ErrorKey | null>(null);
	const [isLoading, setIsLoading] = useState(false);

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		const trimmedName = name.trim();
		if (!trimmedName) {
			setError("flatNameRequired");
			return;
		}
		setError(null);
		setIsLoading(true);
		try {
			await createFlat({
				name: trimmedName,
				// The API refuses an empty text: no description is null.
				description: description.trim() || null,
				currency,
			});
			await refreshUserData();
		} catch (error) {
			setError(handleError(error));
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<Card className="w-full">
			<CardHeader className="font-bold">{t("title")}</CardHeader>
			<CardContent>
				<form className="flex flex-col gap-2" onSubmit={submit}>
					<Label htmlFor="flat-name">{t("nameLabel")}</Label>
					<Input
						id="flat-name"
						type="text"
						value={name}
						maxLength={50}
						className="border border-slate-500"
						onChange={(e) => setName(e.target.value)}
					/>
					<Label htmlFor="flat-description">{t("descriptionLabel")}</Label>
					<Input
						id="flat-description"
						type="text"
						value={description}
						maxLength={255}
						className="border border-slate-500"
						onChange={(e) => setDescription(e.target.value)}
					/>
					<Label htmlFor="flat-currency">{t("currencyLabel")}</Label>
					<select
						id="flat-currency"
						value={currency}
						aria-describedby="flat-currency-warning"
						className="rounded border border-slate-500 bg-white px-2 py-2 text-sm text-gray-800"
						onChange={(e) => setCurrency(e.target.value as Currency)}
					>
						{currencies.map((code) => (
							<option key={code} value={code}>
								{t("currencyOption", {
									code,
									name: currencyName(code, locale),
								})}
							</option>
						))}
					</select>
					<p id="flat-currency-warning" className="text-sm text-slate-700">
						{t("currencyWarning")}
					</p>
					{error && (
						<p className="text-red-500" role="alert">
							{tErrors(error)}
						</p>
					)}
					<Button className="w-full" type="submit" disabled={isLoading}>
						{isLoading ? tCommon("loading") : t("submit")}
					</Button>
				</form>
			</CardContent>
		</Card>
	);
};

export default CreateFlatCard;
