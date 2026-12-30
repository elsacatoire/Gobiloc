import type { DocumentCategory } from "@/utils/documents";

export type FlatDocument = {
	id: number;
	title: string;
	category: DocumentCategory;
	// An https:// address. Gobiloc stores it and never opens it itself.
	url: string;
	note: string;
	// The flatmate who added the link; null once they left the flat.
	added_by: { id: number; username: string } | null;
	created_at: string;
	updated_at: string;
};

export type DocumentDTO = Pick<
	FlatDocument,
	"title" | "category" | "url" | "note"
>;
