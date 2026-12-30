"use client";

import { handleError } from "@/api/handleError";
import { changeData, documentsQuery } from "@/api/queries";
import { deleteDocument } from "@/api/services/documentService";
import { AppDialogContent } from "@/app/components/common/AppDialogContent";
import ErrorMessage from "@/app/components/common/ErrorMessage";
import PageContainer from "@/app/components/common/PageContainer";
import PageStatus from "@/app/components/common/PageStatus";
import PageTitle from "@/app/components/common/PageTitle";
import { Button } from "@/app/components/ui/button";
import { Dialog, DialogHeader, DialogTitle } from "@/app/components/ui/dialog";
import { useConfirm } from "@/context/ConfirmProvider";
import type { ErrorKey } from "@/i18n/errors";
import type { DocumentType } from "@/types/DocumentType";
import isAuth from "@/utils/auth/isAuth";
import { useAuth } from "@/utils/auth/useAuth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import type React from "react";
import { useState } from "react";
import DocumentForm from "./components/DocumentForm";
import DocumentList from "./components/DocumentList";

type Notice = "added" | "updated" | "deleted";

// What the dialog is open for: a new document, or one to change.
type Editing = { document?: DocumentType };

// The documents of the flat: links to files the flatmates keep in their own
// storage. Gobiloc holds the links only (docs/design/flat-documents.md).
const DocumentsPage: React.FC = () => {
	const t = useTranslations("documents");
	const confirm = useConfirm();
	const tConfirm = useTranslations("common.confirm");
	const { user } = useAuth();
	const queryClient = useQueryClient();
	const query = documentsQuery(user?.flat_id);
	const { data, isLoading, error: loadError } = useQuery(query);
	const documents = data ?? [];
	const [error, setError] = useState<ErrorKey | null>(null);
	const [notice, setNotice] = useState<Notice | null>(null);
	const [editing, setEditing] = useState<Editing | null>(null);

	const open = (next: Editing) => {
		setError(null);
		setNotice(null);
		setEditing(next);
	};

	const onSaved = (saved: DocumentType) => {
		const isNew = !documents.some((document) => document.id === saved.id);
		changeData(queryClient, query, (current) =>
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
		if (
			!(await confirm({
				title: t("deleteConfirm.title", { name: document.title }),
				text: t("deleteConfirm.text"),
				action: tConfirm("delete"),
			}))
		) {
			return;
		}
		try {
			await deleteDocument(document.id);
			changeData(queryClient, query, (current) =>
				current.filter((item) => item.id !== document.id),
			);
			setNotice("deleted");
		} catch (error) {
			setError(handleError(error));
		}
	};

	if (!data) {
		return <PageStatus isLoading={isLoading} error={loadError} />;
	}

	return (
		<PageContainer>
			<PageStatus error={loadError} />
			<PageTitle>{t("title")}</PageTitle>
			<p className="text-sm text-slate-700">{t("intro")}</p>
			<Button className="self-start" onClick={() => open({})}>
				<Plus aria-hidden="true" className="mr-1 h-4 w-4" />
				{t("add")}
			</Button>
			{/* Always there, so that a screen reader announces what changes in it. */}
			<output className="block text-sm text-teal-800 empty:hidden">
				{notice && t(`notice.${notice}`)}
			</output>
			<ErrorMessage error={error} />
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
		</PageContainer>
	);
};

export default isAuth(DocumentsPage);
