"use client";

import { handleError } from "@/api/handleError";
import { updateFlat } from "@/api/services/flatService";
import { AppDialogContent } from "@/app/components/customsComponents/common/AppDialogContent";
import ErrorMessage from "@/app/components/customsComponents/common/ErrorMessage";
import { Button } from "@/app/components/ui/button";
import { Dialog, DialogTitle, DialogTrigger } from "@/app/components/ui/dialog";
import { Input } from "@/app/components/ui/input";
import { Label } from "@/app/components/ui/label";
import type { ErrorKey } from "@/i18n/errors";
import type { FlatType } from "@/types/FlatType";
import { Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";

type EditFlatProps = {
	flat: FlatType;
	// Called with the flat the API answers once it has saved it.
	onSaved: (flat: FlatType) => void;
};

// Changes the name and the description of the flat, for all its members.
const EditFlat = ({ flat, onSaved }: EditFlatProps) => {
	const t = useTranslations("profile.editFlat");
	const id = useId();
	const [isOpen, setOpen] = useState(false);
	const [name, setName] = useState(flat.name);
	const [description, setDescription] = useState(flat.description ?? "");
	const [error, setError] = useState<ErrorKey | null>(null);
	const [isSaving, setSaving] = useState(false);

	const changeOpen = (next: boolean) => {
		// Start from the saved values each time the dialog opens.
		setName(flat.name);
		setDescription(flat.description ?? "");
		setError(null);
		setOpen(next);
	};

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		const changes = {
			name: name.trim(),
			// The API refuses an empty text: no description is null.
			description: description.trim() || null,
		};
		if (!changes.name) {
			setError("flatNameRequired");
			return;
		}
		setError(null);
		setSaving(true);
		try {
			onSaved(await updateFlat(changes));
			setOpen(false);
		} catch (failure) {
			setError(handleError(failure));
		}
		setSaving(false);
	};

	return (
		<Dialog open={isOpen} onOpenChange={changeOpen}>
			<DialogTrigger asChild>
				<Button variant="ghost" size="icon" aria-label={t("open")}>
					<Pencil color="teal" aria-hidden="true" className="h-5 w-5" />
				</Button>
			</DialogTrigger>
			<AppDialogContent>
				<DialogTitle>{t("title")}</DialogTitle>
				<form onSubmit={submit} className="flex flex-col gap-2">
					<Label htmlFor={`${id}-name`}>{t("nameLabel")}</Label>
					<Input
						id={`${id}-name`}
						type="text"
						value={name}
						maxLength={50}
						onChange={(event) => setName(event.target.value)}
					/>
					<Label htmlFor={`${id}-description`}>{t("descriptionLabel")}</Label>
					<Input
						id={`${id}-description`}
						type="text"
						value={description}
						maxLength={255}
						onChange={(event) => setDescription(event.target.value)}
					/>
					<p className="text-sm text-slate-700">{t("hint")}</p>
					<ErrorMessage error={error} />
					<Button type="submit" className="self-end" disabled={isSaving}>
						{isSaving ? t("saving") : t("save")}
					</Button>
				</form>
			</AppDialogContent>
		</Dialog>
	);
};

export default EditFlat;
