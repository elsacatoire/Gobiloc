"use client";

import { notFound, useParams } from "next/navigation";
import { useState } from "react";

import { handleError } from "@/api/handleError";
import { changeData, checklistsQuery } from "@/api/queries";
import { updateChecklistName } from "@/api/services/checklistService";
import { checkTask, createTask, deleteTask } from "@/api/services/taskService";
import PageStatus from "@/app/components/customsComponents/common/PageStatus";
import { Card, CardHeader } from "@/app/components/ui/card";
import { getCategoryName } from "@/app/enums/ChecklistCategoryEnum";
import type { ErrorKey } from "@/i18n/errors";
import type { ChecklistType } from "@/types/ChecklistType";
import type { TaskType } from "@/types/TaskType";
import isAuth from "@/utils/auth/isAuth";
import { useAuth } from "@/utils/auth/useAuth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import TaskTable from "../components/TableTasks";
import ChecklistHeader from "./components/ChecklistHeader";
import TaskForm from "./components/TaskForm";

function ChecklistPage() {
	const t = useTranslations("lists");
	// A failed action takes the place of the page, like a failed load.
	const [actionError, setActionError] = useState<ErrorKey | null>(null);
	// The name being typed; null when the checklist is not being renamed.
	const [draftName, setDraftName] = useState<string | null>(null);
	const [newTask, setNewTask] = useState("");

	const params = useParams<{ listId: string }>();
	const checklistId = Number(params.listId);
	const { user } = useAuth();
	const queryClient = useQueryClient();
	const query = checklistsQuery(user?.flat_id);
	const { data, isLoading, isFetching, error } = useQuery(query);
	const checklist = data?.find((item) => item.id === checklistId);
	const tasks = checklist?.tasks ?? [];

	const updateChecklist = (
		change: (current: ChecklistType) => ChecklistType,
	) => {
		changeData(queryClient, query, (current) =>
			current.map((item) => (item.id === checklistId ? change(item) : item)),
		);
	};
	const updateTasks = (change: (current: TaskType[]) => TaskType[]) =>
		updateChecklist((current) => ({
			...current,
			tasks: change(current.tasks),
		}));

	// What the API did before it failed is not known (a flatmate may have
	// deleted the task, or some tasks of a group are gone): read it again.
	const fail = (failure: unknown) => {
		setActionError(handleError(failure));
		queryClient.invalidateQueries({ queryKey: query.queryKey });
	};

	const handleTaskAdd = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		if (!newTask.trim()) return;

		try {
			const created = await createTask(checklistId, newTask);
			updateTasks((current) => [...current, created]);
			setNewTask("");
		} catch (error) {
			fail(error);
		}
	};

	const handleCheckBox = async (idToUpdate: number, state: boolean) => {
		try {
			await checkTask(checklistId, idToUpdate, { done: !state });
			updateTasks((current) =>
				current.map((task) =>
					task.id === idToUpdate ? { ...task, done: !state } : task,
				),
			);
		} catch (error) {
			fail(error);
		}
	};

	const deleteTasks = async (taskIds: number[]) => {
		try {
			await Promise.all(
				taskIds.map((taskId) => deleteTask(checklistId, taskId)),
			);
			updateTasks((current) =>
				current.filter((task) => !taskIds.includes(task.id)),
			);
		} catch (error) {
			fail(error);
		}
	};

	// The checked tasks, whenever they were checked.
	const selectedTasks = tasks
		.filter((task) => task.done)
		.map((task) => task.id);

	const handleDeleteAllTasks = async () => {
		if (!window.confirm(t("tasks.deleteAllConfirm"))) {
			return;
		}
		await deleteTasks(tasks.map((task) => task.id));
	};

	const handleNameSave = async () => {
		if (!draftName?.trim()) return;

		try {
			const saved = await updateChecklistName(checklistId, draftName);
			updateChecklist(() => saved);
			setDraftName(null);
		} catch (error) {
			fail(error);
		}
	};

	if (!data || actionError) {
		return <PageStatus isLoading={isLoading} error={error ?? actionError} />;
	}
	if (!checklist) {
		// Not in what was read a while ago: it may have been created since.
		if (isFetching) return <PageStatus isLoading />;
		notFound();
	}

	return (
		<div className="flex flex-col">
			<PageStatus error={error} />
			<Card className="md:max-w-4xl w-full mx-auto">
				<CardHeader>
					<ChecklistHeader
						isEditing={draftName !== null}
						newChecklistName={draftName ?? checklist.name}
						category={t(`categories.${getCategoryName(checklist.category)}`)}
						onNameChange={(e) => setDraftName(e.target.value)}
						onSave={handleNameSave}
						onCancel={() => setDraftName(null)}
						onEdit={() => setDraftName(checklist.name)}
					/>
					<TaskForm
						newTask={newTask}
						onTaskChange={setNewTask}
						onTaskAdd={handleTaskAdd}
					/>
				</CardHeader>
				<div className="md:max-w-xl m-auto">
					<TaskTable
						tasks={tasks}
						onCheckBoxChange={handleCheckBox}
						onDeleteTask={(taskId) => deleteTasks([taskId])}
						onDeleteSelectedTasks={() => deleteTasks(selectedTasks)}
						onDeleteAllTasks={handleDeleteAllTasks}
						selectedTasks={selectedTasks}
					/>
				</div>
			</Card>
		</div>
	);
}

export default isAuth(ChecklistPage);
