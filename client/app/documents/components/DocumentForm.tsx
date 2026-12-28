"use client";

import { handleError } from "@/api/handleError";
import { createDocument, updateDocument } from "@/api/services/documentService";
import ErrorMessage from "@/app/components/customsComponents/common/ErrorMessage";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { Label } from "@/app/components/ui/label";
import type { ErrorKey } from "@/i18n/errors";
import type { DocumentDTO, DocumentType } from "@/types/DocumentType";
import {
	DOCUMENT_URL_MAX_LENGTH,
	type DocumentCategory,
	defaultDocumentCategory,
	documentCategories,
	isHttpsUrl,
} from "@/utils/documents";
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
	const [error, setError] = useState<ErrorKey | null>(null);
	const [isSaving, setSaving] = useState(false);

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		const values = {
			title: title.trim(),
			category,
			url: url.trim(),
			note: note.trim(),
		};
		if (!values.title) {
			setError("documentNameRequired");
			return;
		}
		if (!isHttpsUrl(values.url)) {
			setError("urlNotHttps");
			return;
		}
		const save = (body: DocumentDTO) =>
			document ? updateDocument(document.id, body) : createDocument(body);
		setError(null);
		setSaving(true);
		try {
			onSaved(await save(values));
		} catch (error) {
			// The fields are kept, so the user can try again.
			setError(handleError(error));
			setSaving(false);
		}
	};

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
			<p id={`${id}-url-hint`} className="text-sm text-slate-700">
				{t("form.urlHint")}
			</p>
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
					disabled={isSaving}
				>
					{t("form.cancel")}
				</Button>
				<Button type="submit" disabled={isSaving}>
					{isSaving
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
