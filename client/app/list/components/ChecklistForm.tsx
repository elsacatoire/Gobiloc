"use client";

import { createChecklist } from "@/api/services/checklistService";
import ErrorMessage from "@/app/components/common/ErrorMessage";
import Select from "@/app/components/common/Select";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { Label } from "@/app/components/ui/label";
import type { ChecklistType } from "@/types/ChecklistType";
import { checklistCategories } from "@/utils/checklistCategories";
import { useSubmit } from "@/utils/useSubmit";
import { useTranslations } from "next-intl";
import { useState } from "react";

type ChecklistFormProps = {
	// Called with the checklist the API has created.
	onSuccess: (checklist: ChecklistType) => void;
};

const ChecklistForm = ({ onSuccess }: ChecklistFormProps) => {
	const t = useTranslations("lists");
	const [category, setCategory] = useState<number | null>(null);
	const [name, setName] = useState("");

	const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) =>
		setName(e.target.value);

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
					<Select
						id="checklist-type"
						value={category ?? ""}
						onChange={(event) =>
							setCategory(
								event.target.value ? Number(event.target.value) : null,
							)
						}
					>
						<option value="">{t("form.typePlaceholder")}</option>
						{Object.entries(checklistCategories).map(([id, name]) => {
							const label = t(`categories.${name}`);
							return (
								<option key={id} value={id}>
									{label.charAt(0).toUpperCase() + label.slice(1)}
								</option>
							);
						})}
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

export default ChecklistForm;
