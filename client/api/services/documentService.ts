import { request } from "@/api/request";
import type { DocumentDTO, DocumentType } from "@/types/DocumentType";
import { apiFlatClient } from "@/utils/api";

// The links to the documents of the user's flat.
export const fetchDocuments = (): Promise<DocumentType[]> =>
	request(apiFlatClient.get("/document/"), "documentsFetchFailed");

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
