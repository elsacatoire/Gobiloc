"use client";

import { handleError } from "@/api/handleError";
import { createChecklist } from "@/api/services/checklistService";
import ErrorMessage from "@/app/components/customsComponents/common/ErrorMessage";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { Label } from "@/app/components/ui/label";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/app/components/ui/select";
import {
	ChecklistCategory,
	getCategoryId,
	getCategoryName,
} from "@/app/enums/ChecklistCategoryEnum";
import type { ErrorKey } from "@/i18n/errors";
import type { ChecklistType } from "@/types/ChecklistType";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { FormEvent } from "react";

type ChecklistFormProps = {
	// Called with the checklist the API has created.
	onSuccess: (checklist: ChecklistType) => void;
};

export const ChecklistForm: React.FC<ChecklistFormProps> = ({ onSuccess }) => {
	const t = useTranslations("lists");
	const [category, setCategory] = useState<number | null>(null);
	const [name, setName] = useState("");
	const [error, setError] = useState<ErrorKey | null>(null);
	const [isSaving, setSaving] = useState(false);

	const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) =>
		setName(e.target.value);
	const handleCategoryChange = (value: string) =>
		setCategory(getCategoryId(value as ChecklistCategory));

	const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		if (isSaving) return;
		setError(null);
		setSaving(true);
		// Once created, the form stays blocked: the page of the checklist opens.
		try {
			onSuccess(await createChecklist({ name, category }));
		} catch (error) {
			setError(handleError(error));
			setSaving(false);
		}
	};

	return (
		<form onSubmit={handleSubmit}>
			<div className="flex flex-col gap-4 py-4">
				<div className="flex items-center gap-4">
					<Label htmlFor="checklist-type" className="text-right">
						{t("form.typeLabel")}
					</Label>
					<Select onValueChange={handleCategoryChange}>
						<SelectTrigger id="checklist-type">
							<SelectValue
								placeholder={
									category
										? t(`categories.${getCategoryName(category)}`)
										: t("form.typePlaceholder")
								}
							/>
						</SelectTrigger>
						<SelectContent>
							<SelectGroup>
								{Object.values(ChecklistCategory).map((category) => {
									const label = t(`categories.${category}`);
									return (
										<SelectItem key={category} value={category}>
											{label.charAt(0).toUpperCase() + label.slice(1)}
										</SelectItem>
									);
								})}
							</SelectGroup>
						</SelectContent>
					</Select>
				</div>

				<div className="flex items-center gap-4">
					<Label htmlFor="checklist-title" className="text-right">
						{t("form.titleLabel")}
					</Label>
					<Input
						id="checklist-title"
						value={name}
						onChange={handleNameChange}
					/>
				</div>

				<ErrorMessage error={error} />
			</div>
			<div className="flex justify-end">
				<Button type="submit" disabled={isSaving}>
					{t("form.submit")}
				</Button>
			</div>
		</form>
	);
};
