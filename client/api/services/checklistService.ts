import { apiErrorKey } from "@/api/apiError";
import { request } from "@/api/request";
import { AppError } from "@/i18n/errors";
import type { ChecklistDTO, ChecklistType } from "@/types/ChecklistType";
import { apiFlatClient } from "@/utils/api";
import { isAxiosError } from "axios";

// The checklist, or null when the flat has no checklist with this id.
export const fetchChecklist = async (
	idList: number,
): Promise<ChecklistType | null> => {
	try {
		const response = await apiFlatClient.get(`/todo/${idList}/`);
		return response.data;
	} catch (error) {
		// The one status with a meaning here: the page shows "not found".
		if (isAxiosError(error) && error.response?.status === 404) {
			return null;
		}
		throw new AppError(apiErrorKey(error) ?? "listFetchFailed");
	}
};

export const fetchChecklists = (): Promise<ChecklistType[]> =>
	request(apiFlatClient.get("/todo/"), "listsFetchFailed");

export const createChecklist = (data: ChecklistDTO): Promise<ChecklistType> =>
	request(apiFlatClient.post("/todo/", data), "listCreateFailed");

export const deleteChecklist = (idChecklist: number): Promise<void> =>
	request(apiFlatClient.delete(`/todo/${idChecklist}/`), "listDeleteFailed");

export const updateChecklistName = async (
	idChecklist: number,
	data: string,
): Promise<void> => {
	await request(
		apiFlatClient.patch(`/todo/${idChecklist}/`, { name: data }),
		"listUpdateFailed",
	);
};
