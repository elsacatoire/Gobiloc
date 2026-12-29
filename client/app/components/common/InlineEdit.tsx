"use client";

import { handleError } from "@/api/handleError";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import type { ErrorKey } from "@/i18n/errors";
import { Check, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import ErrorMessage from "./ErrorMessage";

type InlineEditProps = {
	// The name of the field, for screen readers.
	label: string;
	// The text to change.
	value: string;
	maxLength: number;
	// Saves the new text; fails when the API refuses it.
	onSave: (text: string) => Promise<void>;
	// Called when the edition ends, saved or not.
	onClose: () => void;
};

// Changes a short text where it is shown: a field, a button to save and one to
// cancel. Enter saves, Escape cancels. A refused text stays in the field.
const InlineEdit = ({
	label,
	value,
	maxLength,
	onSave,
	onClose,
}: InlineEditProps) => {
	const t = useTranslations("common.inlineEdit");
	const [text, setText] = useState(value);
	const [isSaving, setSaving] = useState(false);
	const [error, setError] = useState<ErrorKey | null>(null);
	const field = useRef<HTMLInputElement>(null);

	// The user has just asked to change this text.
	useEffect(() => field.current?.focus(), []);

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		const next = text.trim();
		if (!next) {
			setError("fieldRequired");
			return;
		}
		if (next === value) {
			onClose();
			return;
		}
		setError(null);
		setSaving(true);
		try {
			await onSave(next);
			onClose();
		} catch (failure) {
			setError(handleError(failure));
			setSaving(false);
		}
	};

	return (
		<form onSubmit={submit} className="flex w-full flex-col gap-1">
			<div className="flex items-center gap-2">
				<Input
					ref={field}
					type="text"
					aria-label={label}
					value={text}
					maxLength={maxLength}
					onChange={(event) => setText(event.target.value)}
					onKeyDown={(event) => event.key === "Escape" && onClose()}
				/>
				<Button
					type="submit"
					size="icon"
					className="shrink-0"
					aria-label={t("save")}
					disabled={isSaving}
				>
					<Check aria-hidden="true" className="h-5 w-5" />
				</Button>
				<Button
					type="button"
					size="icon"
					variant="outline"
					className="shrink-0"
					aria-label={t("cancel")}
					onClick={onClose}
				>
					<X aria-hidden="true" className="h-5 w-5" />
				</Button>
			</div>
			<ErrorMessage error={error} />
		</form>
	);
};

export default InlineEdit;
