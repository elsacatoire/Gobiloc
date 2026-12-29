"use client";

import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { AppError } from "@/i18n/errors";
import { useSubmit } from "@/utils/useSubmit";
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
	const field = useRef<HTMLInputElement>(null);

	// The user has just asked to change this text.
	useEffect(() => field.current?.focus(), []);

	const { submit, isSending, error } = useSubmit({
		read: () => {
			const next = text.trim();
			if (!next) throw new AppError("fieldRequired");
			return next;
		},
		send: async (next) => {
			if (next !== value) await onSave(next);
			onClose();
		},
	});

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
					disabled={isSending}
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
