"use client";

import { handleError } from "@/api/handleError";
import { createFlatInvites } from "@/api/services/flatInviteService";
import { createFlat } from "@/api/services/flatService";
import ErrorMessage from "@/app/components/common/ErrorMessage";
import { Button } from "@/app/components/ui/button";
import { Card, CardContent, CardHeader } from "@/app/components/ui/card";
import { Input } from "@/app/components/ui/input";
import { Label } from "@/app/components/ui/label";
import type { ErrorKey } from "@/i18n/errors";
import { useAuth } from "@/utils/auth/useAuth";
import {
	type Currency,
	currencies,
	currencyName,
	defaultCurrency,
} from "@/utils/currency";
import type { FlatSetupResult, SetupInvitation } from "@/utils/invitation";
import { Plus, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";

// One invitation per person: more than a flat usually holds.
export const MAX_FLATMATES = 10;

type FlatmateRow = { id: number; name: string };

type CreateFlatCardProps = {
	// Called once the flat exists, with the invitations of its flatmates.
	onCreated?: (result: FlatSetupResult) => void;
};

// One invitation per name, in one call. When it fails the codes are null: the
// result card offers to try again, name by name.
const inviteAll = async (
	flatId: number,
	names: string[],
): Promise<SetupInvitation[]> => {
	if (names.length === 0) return [];
	try {
		const created = await createFlatInvites(flatId, names.length);
		return names.map((name, index) => ({ name, code: created[index].code }));
	} catch {
		return names.map((name) => ({ name, code: null }));
	}
};

// Form shown to a user who has no flat yet: the flat and the people to invite,
// in one go. It creates the flat, then the invitations of the people named, and
// hands the result to the page, which shows the invitation links. An
// invitation that fails does not undo the flat: the result says which one.
// Then the session takes the new flat, so that the rest of the app sees it.
// The budget of the flat is opened with it, so its currency is chosen here,
// with a notice: it can be changed until the first expense, not after.
const CreateFlatCard: React.FC<CreateFlatCardProps> = ({ onCreated }) => {
	const t = useTranslations("home.createFlat");
	const locale = useLocale();
	const { updateUser } = useAuth();
	const [currency, setCurrency] = useState<Currency>(defaultCurrency);
	const [name, setName] = useState("");
	const [description, setDescription] = useState("");
	const nextRowId = useRef(1);
	const [flatmates, setFlatmates] = useState<FlatmateRow[]>([
		{ id: 0, name: "" },
	]);
	const rowInputs = useRef(new Map<number, HTMLInputElement>());
	const addButton = useRef<HTMLButtonElement>(null);
	const [error, setError] = useState<ErrorKey | null>(null);
	const [isLoading, setIsLoading] = useState(false);

	const addFlatmate = () => {
		const id = nextRowId.current++;
		setFlatmates((rows) => [...rows, { id, name: "" }]);
		// The new field takes the focus once it is on the page.
		requestAnimationFrame(() => rowInputs.current.get(id)?.focus());
	};

	const removeFlatmate = (id: number) => {
		setFlatmates((rows) => rows.filter((row) => row.id !== id));
		// The button that had the focus is gone: give it to the one that stays.
		addButton.current?.focus();
	};

	const renameFlatmate = (id: number, value: string) =>
		setFlatmates((rows) =>
			rows.map((row) => (row.id === id ? { ...row, name: value } : row)),
		);

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		const trimmedName = name.trim();
		if (!trimmedName) {
			setError("flatNameRequired");
			return;
		}
		// An empty line invites nobody.
		const names = flatmates.map((row) => row.name.trim()).filter(Boolean);
		const newFlat = {
			name: trimmedName,
			// The API refuses an empty text: no description is null.
			description: description.trim() || null,
			currency,
		};
		setError(null);
		setIsLoading(true);
		try {
			const flat = await createFlat(newFlat);
			// The flat exists from here on: a failed invitation is reported in
			// the result, not as a failure of the form.
			const invitations = await inviteAll(flat.id, names);
			if (onCreated) onCreated({ flatName: flat.name, invitations });
			updateUser({ flat_id: flat.id });
		} catch (error) {
			setError(handleError(error));
		}
		setIsLoading(false);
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
						onChange={(e) => setName(e.target.value)}
					/>
					<Label htmlFor="flat-description">{t("descriptionLabel")}</Label>
					<Input
						id="flat-description"
						type="text"
						value={description}
						maxLength={255}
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
					<fieldset
						className="mt-2 flex flex-col gap-2"
						aria-describedby="flat-flatmates-hint"
					>
						<legend className="text-sm font-medium">
							{t("flatmatesLegend")}
						</legend>
						<p id="flat-flatmates-hint" className="text-sm text-slate-700">
							{t("flatmatesHint")}
						</p>
						<ul className="flex flex-col gap-2">
							{flatmates.map((row, index) => (
								<li key={row.id} className="flex gap-2">
									<Input
										ref={(input) => {
											if (input) {
												rowInputs.current.set(row.id, input);
											} else {
												rowInputs.current.delete(row.id);
											}
										}}
										type="text"
										value={row.name}
										maxLength={50}
										autoComplete="off"
										aria-label={t("flatmateLabel", { number: index + 1 })}
										placeholder={t("flatmatePlaceholder")}
										className="border border-slate-500"
										onChange={(e) => renameFlatmate(row.id, e.target.value)}
									/>
									<Button
										type="button"
										variant="outline"
										size="icon"
										className="shrink-0"
										aria-label={t("flatmateRemoveLabel", {
											number: index + 1,
										})}
										onClick={() => removeFlatmate(row.id)}
									>
										<Trash2 aria-hidden="true" className="h-4 w-4" />
									</Button>
								</li>
							))}
						</ul>
						{flatmates.length < MAX_FLATMATES && (
							<Button
								ref={addButton}
								type="button"
								variant="outline"
								className="self-start"
								onClick={addFlatmate}
							>
								<Plus aria-hidden="true" className="mr-1 h-4 w-4" />
								{t("flatmateAdd")}
							</Button>
						)}
					</fieldset>
					<ErrorMessage error={error} />
					<Button className="w-full" type="submit" disabled={isLoading}>
						{isLoading ? t("submitting") : t("submit")}
					</Button>
				</form>
			</CardContent>
		</Card>
	);
};

export default CreateFlatCard;
