"use client";

import { createChecklist } from "@/api/services/checklistService";
import ErrorMessage from "@/app/components/common/ErrorMessage";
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
import type { ChecklistType } from "@/types/ChecklistType";
import { useSubmit } from "@/utils/useSubmit";
import { useTranslations } from "next-intl";
import { useState } from "react";

type ChecklistFormProps = {
	// Called with the checklist the API has created.
	onSuccess: (checklist: ChecklistType) => void;
};

export const ChecklistForm: React.FC<ChecklistFormProps> = ({ onSuccess }) => {
	const t = useTranslations("lists");
	const [category, setCategory] = useState<number | null>(null);
	const [name, setName] = useState("");

	const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) =>
		setName(e.target.value);
	const handleCategoryChange = (value: string) =>
		setCategory(getCategoryId(value as ChecklistCategory));

	// Once created, the page of the checklist opens.
	const { submit, isSending, error } = useSubmit({
		read: () => ({ name, category }),
		send: async (checklist) => onSuccess(await createChecklist(checklist)),
		once: true,
	});

	return (
		<form onSubmit={submit}>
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
				<Button type="submit" disabled={isSending}>
					{t("form.submit")}
				</Button>
			</div>
		</form>
	);
};
