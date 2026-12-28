import { apiErrorKey } from "@/api/apiError";
import { AppError } from "@/i18n/errors";
import type { DocumentDTO, DocumentType } from "@/types/DocumentType";
import { apiFlatClient } from "@/utils/api";

// The links to the documents of the user's flat.
export const fetchDocuments = async (): Promise<DocumentType[]> => {
	try {
		const response = await apiFlatClient.get("/document/");
		return response.data;
	} catch (error) {
		throw new AppError("documentsFetchFailed");
	}
};

export const createDocument = async (
	document: DocumentDTO,
): Promise<DocumentType> => {
	try {
		const response = await apiFlatClient.post("/document/", document);
		return response.data;
	} catch (error) {
		throw new AppError(apiErrorKey(error) ?? "documentAddFailed");
	}
};

export const updateDocument = async (
	id: number,
	document: DocumentDTO,
): Promise<DocumentType> => {
	try {
		const response = await apiFlatClient.patch(`/document/${id}/`, document);
		return response.data;
	} catch (error) {
		throw new AppError(apiErrorKey(error) ?? "documentUpdateFailed");
	}
};

export const deleteDocument = async (id: number): Promise<void> => {
	try {
		await apiFlatClient.delete(`/document/${id}/`);
	} catch (error) {
		throw new AppError("documentDeleteFailed");
	}
};
