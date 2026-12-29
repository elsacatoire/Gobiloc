import { request } from "@/api/request";
import { AppError } from "@/i18n/errors";
import type { ChecklistDTO, ChecklistType } from "@/types/ChecklistType";
import { apiFlatClient } from "@/utils/api";

// The checklists of the flat, each with its tasks.
export const fetchChecklists = async (): Promise<ChecklistType[]> => {
	const checklists = await request<ChecklistType[]>(
		apiFlatClient.get("/todo/"),
		"listsFetchFailed",
	);
	if (!Array.isArray(checklists)) {
		throw new AppError("invalidData");
	}
	return checklists;
};

export const createChecklist = (data: ChecklistDTO): Promise<ChecklistType> =>
	request(apiFlatClient.post("/todo/", data), "listCreateFailed");

export const deleteChecklist = (idChecklist: number): Promise<void> =>
	request(apiFlatClient.delete(`/todo/${idChecklist}/`), "listDeleteFailed");

export const updateChecklistName = (
	idChecklist: number,
	data: string,
): Promise<ChecklistType> =>
	request(
		apiFlatClient.patch(`/todo/${idChecklist}/`, { name: data }),
		"listUpdateFailed",
	);
