import type { DocumentCategory } from "@/utils/documents";

// A link to a document of the flat, kept in a storage that is not Gobiloc.
export type DocumentType = {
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

// What the form sends to add or change a document.
export type DocumentDTO = Pick<
	DocumentType,
	"title" | "category" | "url" | "note"
>;
