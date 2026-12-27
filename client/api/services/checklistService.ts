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
		if (isAxiosError(error) && error.response?.status === 404) {
			return null;
		}
		throw new AppError("listFetchFailed");
	}
};

export const fetchChecklists = async () => {
	try {
		const response = await apiFlatClient.get("/todo/");
		return response.data as ChecklistType[];
	} catch (error) {
		throw new AppError("listsFetchFailed");
	}
};

export const createChecklist = async (data: ChecklistDTO) => {
	try {
		const response = await apiFlatClient.post("/todo/", data);
		return response.data;
	} catch (error) {
		throw new AppError("createFailed");
	}
};

export const deleteChecklist = async (idChecklist: number) => {
	try {
		await apiFlatClient.delete(`/todo/${idChecklist}/`);
	} catch (error) {
		throw new AppError("todoDeleteFailed");
	}
};

export const updateChecklistName = async (
	idChecklist: number,
	data: string,
) => {
	const newName = {
		name: data,
	};
	try {
		await apiFlatClient.patch(`/todo/${idChecklist}/`, newName);
	} catch (error) {
		throw new AppError("listUpdateFailed");
	}
};
