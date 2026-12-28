"use client";

import { handleError } from "@/api/handleError";
import { deleteDocument, fetchDocuments } from "@/api/services/documentService";
import { AppDialogContent } from "@/app/components/customsComponents/common/AppDialogContent";
import { Button } from "@/app/components/ui/button";
import { Dialog, DialogHeader, DialogTitle } from "@/app/components/ui/dialog";
import type { ErrorKey } from "@/i18n/errors";
import type { DocumentType } from "@/types/DocumentType";
import isAuth from "@/utils/auth/isAuth";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import DocumentForm from "./components/DocumentForm";
import DocumentList from "./components/DocumentList";

type Notice = "added" | "updated" | "deleted";

// What the dialog is open for: a new document, or one to change.
type Editing = { document?: DocumentType };

// The documents of the flat: links to files the flatmates keep in their own
// storage. Gobiloc holds the links only (docs/design/flat-documents.md).
const DocumentsPage: React.FC = () => {
	const t = useTranslations("documents");
	const tCommon = useTranslations("common");
	const tErrors = useTranslations("errors");
	const [documents, setDocuments] = useState<DocumentType[]>([]);
	const [isLoading, setLoading] = useState(true);
	const [loadError, setLoadError] = useState<ErrorKey | null>(null);
	const [error, setError] = useState<ErrorKey | null>(null);
	const [notice, setNotice] = useState<Notice | null>(null);
	const [editing, setEditing] = useState<Editing | null>(null);
	const didMountRef = useRef(false);

	useEffect(() => {
		if (didMountRef.current) return;
		didMountRef.current = true;
		const load = async () => {
			try {
				const data = await fetchDocuments();
				if (Array.isArray(data)) {
					setDocuments(data);
				} else {
					setLoadError("invalidData");
				}
			} catch (error) {
				setLoadError(handleError(error));
			} finally {
				setLoading(false);
			}
		};
		load();
	}, []);

	const open = (next: Editing) => {
		setError(null);
		setNotice(null);
		setEditing(next);
	};

	const onSaved = (saved: DocumentType) => {
		const isNew = !documents.some((document) => document.id === saved.id);
		setDocuments((current) =>
			isNew
				? [...current, saved]
				: current.map((document) =>
						document.id === saved.id ? saved : document,
					),
		);
		setEditing(null);
		setNotice(isNew ? "added" : "updated");
	};

	const onDelete = async (document: DocumentType) => {
		setError(null);
		setNotice(null);
		if (!window.confirm(t("deleteConfirm", { name: document.title }))) {
			return;
		}
		try {
			await deleteDocument(document.id);
			setDocuments((current) =>
				current.filter((item) => item.id !== document.id),
			);
			setNotice("deleted");
		} catch (error) {
			setError(handleError(error));
		}
	};

	if (isLoading) return <p>{tCommon("loading")}</p>;
	if (loadError)
		return (
			<p role="alert">
				{tCommon("errorMessage", { message: tErrors(loadError) })}
			</p>
		);

	return (
		<div className="flex flex-col gap-3 md:max-w-3xl md:m-auto">
			<h1 className="text-2xl font-bold">{t("title")}</h1>
			<p className="text-sm text-slate-700">{t("intro")}</p>
			<Button className="self-start" onClick={() => open({})}>
				<Plus aria-hidden="true" className="mr-1 h-4 w-4" />
				{t("add")}
			</Button>
			{/* Always there, so that a screen reader announces what changes in it. */}
			<output className="block text-sm text-teal-800 empty:hidden">
				{notice && t(`notice.${notice}`)}
			</output>
			{error && (
				<p className="text-red-700 text-sm" role="alert">
					{tErrors(error)}
				</p>
			)}
			{documents.length > 0 ? (
				<DocumentList
					documents={documents}
					onEdit={(document) => open({ document })}
					onDelete={onDelete}
				/>
			) : (
				<p className="mt-6 text-center text-lg font-semibold text-gray-500">
					{t("empty")}
				</p>
			)}
			<Dialog
				open={editing !== null}
				onOpenChange={(isOpen) => !isOpen && setEditing(null)}
			>
				<AppDialogContent className="sm:max-w-[425px]">
					<DialogHeader>
						<DialogTitle>
							{editing?.document ? t("dialog.editTitle") : t("dialog.addTitle")}
						</DialogTitle>
					</DialogHeader>
					{editing && (
						<DocumentForm
							key={editing.document?.id ?? "new"}
							document={editing.document}
							onSaved={onSaved}
							onCancel={() => setEditing(null)}
						/>
					)}
				</AppDialogContent>
			</Dialog>
		</div>
	);
};

export default isAuth(DocumentsPage);
