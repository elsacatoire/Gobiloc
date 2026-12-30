import { request } from "@/api/request";
import { AppError } from "@/i18n/errors";
import type { Checklist, ChecklistDTO } from "@/types/checklist";
import { apiFlatClient } from "@/utils/api";

// The checklists of the flat, each with its tasks.
export const fetchChecklists = async (): Promise<Checklist[]> => {
	const checklists = await request<Checklist[]>(
		apiFlatClient.get("/todo/"),
		"listsFetchFailed",
	);
	if (!Array.isArray(checklists)) {
		throw new AppError("invalidData");
	}
	return checklists;
};

export const createChecklist = (data: ChecklistDTO): Promise<Checklist> =>
	request(apiFlatClient.post("/todo/", data), "listCreateFailed");

export const deleteChecklist = (idChecklist: number): Promise<void> =>
	request(apiFlatClient.delete(`/todo/${idChecklist}/`), "listDeleteFailed");

export const updateChecklistName = (
	idChecklist: number,
	data: string,
): Promise<Checklist> =>
	request(
		apiFlatClient.patch(`/todo/${idChecklist}/`, { name: data }),
		"listUpdateFailed",
	);
