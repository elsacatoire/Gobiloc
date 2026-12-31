"use client";

import { createChecklist } from "@/api/services/checklistService";
import ErrorMessage from "@/app/components/common/ErrorMessage";
import Select from "@/app/components/common/Select";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { Label } from "@/app/components/ui/label";
import type { Checklist } from "@/types/checklist";
import {
	type ChecklistCategory,
	checklistCategories,
} from "@/utils/checklistCategories";
import { useSubmit } from "@/utils/useSubmit";
import { useTranslations } from "next-intl";
import { useState } from "react";

type ChecklistFormProps = {
	onSuccess: (checklist: Checklist) => void;
};

const ChecklistForm = ({ onSuccess }: ChecklistFormProps) => {
	const t = useTranslations("lists");
	const [category, setCategory] = useState<ChecklistCategory>();
	const [name, setName] = useState("");

	const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) =>
		setName(e.target.value);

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
								event.target.value
									? (event.target.value as ChecklistCategory)
									: undefined,
							)
						}
					>
						<option value="">{t("form.typePlaceholder")}</option>
						{checklistCategories.map((value) => {
							const label = t(`categories.${value}`);
							return (
								<option key={value} value={value}>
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
