import { request } from "@/api/request";
import type { TaskChanges, TaskType } from "@/types/TaskType";
import { apiFlatClient } from "@/utils/api";

export const updateTask = (
	idChecklist: number,
	idTask: number,
	updatedData: TaskChanges,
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
		apiFlatClient.post(`/todo/${idChecklist}/task/`, { content: data }),
		"createFailed",
	);

// Deletes tasks of one checklist in one call: all of them, or none when it
// fails. A task that is already gone is not an error.
export const deleteTasks = (
	idChecklist: number,
	idTasks: number[],
): Promise<void> =>
	request(
		apiFlatClient.post(`/todo/${idChecklist}/task/delete-many/`, {
			ids: idTasks,
		}),
		"deleteFailed",
	);
