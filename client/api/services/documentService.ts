import { request } from "@/api/request";
import { AppError } from "@/i18n/errors";
import type { DocumentDTO, DocumentType } from "@/types/DocumentType";
import { apiFlatClient } from "@/utils/api";

// The links to the documents of the user's flat.
export const fetchDocuments = async (): Promise<DocumentType[]> => {
	const documents = await request<DocumentType[]>(
		apiFlatClient.get("/document/"),
		"documentsFetchFailed",
	);
	if (!Array.isArray(documents)) {
		throw new AppError("invalidData");
	}
	return documents;
};

export const createDocument = (document: DocumentDTO): Promise<DocumentType> =>
	request(apiFlatClient.post("/document/", document), "documentAddFailed");

export const updateDocument = (
	id: number,
	document: DocumentDTO,
): Promise<DocumentType> =>
	request(
		apiFlatClient.patch(`/document/${id}/`, document),
		"documentUpdateFailed",
	);

export const deleteDocument = (id: number): Promise<void> =>
	request(apiFlatClient.delete(`/document/${id}/`), "documentDeleteFailed");
