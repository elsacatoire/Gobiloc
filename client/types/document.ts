import type { DocumentCategory } from "@/utils/documents";

export type FlatDocument = {
	id: number;
	title: string;
	category: DocumentCategory;
	// An https:// address. Gobiloc stores it and never opens it itself.
	url: string;
	note: string;
	// Who added the link; null once they have deleted their account.
	added_by: { id: number; username: string; has_left: boolean } | null;
	created_at: string;
	updated_at: string;
};

export type DocumentDTO = Pick<
	FlatDocument,
	"title" | "category" | "url" | "note"
>;
