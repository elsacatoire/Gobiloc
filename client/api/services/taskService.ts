import { request } from "@/api/request";
import type { TaskType } from "@/types/TaskType";
import { apiFlatClient } from "@/utils/api";

export const checkTask = (
	idChecklist: number,
	idTask: number,
	updatedData: Partial<TaskType>,
): Promise<TaskType> =>
	request(
		apiFlatClient.patch(`/todo/${idChecklist}/task/${idTask}/`, updatedData),
		"updateFailed",
	);

export const createTask = (
	idChecklist: number,
	data: string,
): Promise<TaskType> =>
	request(
		apiFlatClient.post(`/todo/${idChecklist}/task/`, {
			todo: idChecklist,
			content: data,
		}),
		"createFailed",
	);

export const deleteTask = (
	idChecklist: number,
	idTask: number,
): Promise<void> =>
	request(
		apiFlatClient.delete(`/todo/${idChecklist}/task/${idTask}/`),
		"deleteFailed",
	);
