import { AppError, type ErrorKey } from "@/i18n/errors";
import type { TaskType } from "@/types/TaskType";
import { apiFlatClient } from "@/utils/api";

const handleRequest = async <T>(
	request: Promise<{ data: T }>,
	errorKey: ErrorKey,
): Promise<T> => {
	try {
		const response = await request;
		return response.data;
	} catch (error) {
		throw new AppError(errorKey);
	}
};

export const checkTask = async (
	idChecklist: number,
	idTask: number,
	updatedData: Partial<TaskType>,
): Promise<TaskType> => {
	return handleRequest<TaskType>(
		apiFlatClient.patch(`/todo/${idChecklist}/task/${idTask}/`, updatedData),
		"updateFailed",
	);
};

export const createTask = async (
	idChecklist: number,
	data: string,
): Promise<TaskType> => {
	const newTask = {
		todo: idChecklist,
		content: data,
	};
	return handleRequest<TaskType>(
		apiFlatClient.post(`/todo/${idChecklist}/task/`, newTask),
		"createFailed",
	);
};

export const deleteTask = async (
	idChecklist: number,
	idTask: number,
): Promise<void> => {
	return handleRequest<void>(
		apiFlatClient.delete(`/todo/${idChecklist}/task/${idTask}/`),
		"deleteFailed",
	);
};
