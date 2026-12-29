"use client";

import { createDocument, updateDocument } from "@/api/services/documentService";
import ErrorMessage from "@/app/components/common/ErrorMessage";
import FieldHint from "@/app/components/common/FieldHint";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { Label } from "@/app/components/ui/label";
import { AppError } from "@/i18n/errors";
import type { DocumentType } from "@/types/DocumentType";
import {
	DOCUMENT_URL_MAX_LENGTH,
	type DocumentCategory,
	defaultDocumentCategory,
	documentCategories,
	isHttpsUrl,
} from "@/utils/documents";
import { useSubmit } from "@/utils/useSubmit";
import { useTranslations } from "next-intl";
import type React from "react";
import { useId, useState } from "react";

type DocumentFormProps = {
	// The document to change; left out to add one.
	document?: DocumentType;
	onSaved: (document: DocumentType) => void;
	onCancel: () => void;
};

// The form that adds or changes a link to a document. It checks the link the
// way the API does, so that the user reads what to fix before sending.
const DocumentForm: React.FC<DocumentFormProps> = ({
	document,
	onSaved,
	onCancel,
}) => {
	const t = useTranslations("documents");
	const id = useId();
	const [title, setTitle] = useState(document?.title ?? "");
	const [category, setCategory] = useState<DocumentCategory>(
		document?.category ?? defaultDocumentCategory,
	);
	const [url, setUrl] = useState(document?.url ?? "");
	const [note, setNote] = useState(document?.note ?? "");

	const { submit, isSending, error } = useSubmit({
		read: () => {
			if (!title.trim()) throw new AppError("documentNameRequired");
			if (!isHttpsUrl(url.trim())) throw new AppError("urlNotHttps");
			return {
				title: title.trim(),
				category,
				url: url.trim(),
				note: note.trim(),
			};
		},
		send: async (values) =>
			onSaved(
				document
					? await updateDocument(document.id, values)
					: await createDocument(values),
			),
	});

	return (
		<form className="flex flex-col gap-2" onSubmit={submit} noValidate>
			<Label htmlFor={`${id}-title`}>{t("form.nameLabel")}</Label>
			<Input
				id={`${id}-title`}
				type="text"
				value={title}
				maxLength={100}
				className="border border-slate-500"
				onChange={(e) => setTitle(e.target.value)}
			/>
			<Label htmlFor={`${id}-category`}>{t("form.categoryLabel")}</Label>
			<select
				id={`${id}-category`}
				value={category}
				className="rounded border border-slate-500 bg-white px-2 py-2 text-sm text-gray-800"
				onChange={(e) => setCategory(e.target.value as DocumentCategory)}
			>
				{documentCategories.map((value) => (
					<option key={value} value={value}>
						{t(`categories.${value}`)}
					</option>
				))}
			</select>
			<Label htmlFor={`${id}-url`}>{t("form.urlLabel")}</Label>
			<Input
				id={`${id}-url`}
				type="url"
				inputMode="url"
				autoComplete="off"
				value={url}
				maxLength={DOCUMENT_URL_MAX_LENGTH}
				placeholder={t("form.urlPlaceholder")}
				aria-describedby={`${id}-url-hint`}
				className="border border-slate-500"
				onChange={(e) => setUrl(e.target.value)}
			/>
			<FieldHint id={`${id}-url-hint`}>{t("form.urlHint")}</FieldHint>
			<Label htmlFor={`${id}-note`}>{t("form.noteLabel")}</Label>
			<Input
				id={`${id}-note`}
				type="text"
				value={note}
				maxLength={255}
				className="border border-slate-500"
				onChange={(e) => setNote(e.target.value)}
			/>
			<ErrorMessage error={error} />
			<div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
				<Button
					type="button"
					variant="outline"
					onClick={onCancel}
					disabled={isSending}
				>
					{t("form.cancel")}
				</Button>
				<Button type="submit" disabled={isSending}>
					{isSending
						? t("form.saving")
						: document
							? t("form.submitEdit")
							: t("form.submitAdd")}
				</Button>
			</div>
		</form>
	);
};

export default DocumentForm;
