"use client";

import PageContainer from "@/app/components/common/PageContainer";
import { useConfirm } from "@/context/ConfirmProvider";
import { notFound, useParams } from "next/navigation";
import { useState } from "react";

import { handleError } from "@/api/handleError";
import { changeData, checklistsQuery } from "@/api/queries";
import { updateChecklistName } from "@/api/services/checklistService";
import {
	createTask,
	deleteTasks,
	updateTask,
} from "@/api/services/taskService";
import PageStatus from "@/app/components/common/PageStatus";
import { Card, CardHeader } from "@/app/components/ui/card";
import { getCategoryName } from "@/app/enums/ChecklistCategoryEnum";
import TaskTable from "@/app/list/components/TaskTable";
import type { ErrorKey } from "@/i18n/errors";
import type { ChecklistType } from "@/types/ChecklistType";
import type { TaskType } from "@/types/TaskType";
import isAuth from "@/utils/auth/isAuth";
import { useAuth } from "@/utils/auth/useAuth";
import { useSubmit } from "@/utils/useSubmit";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import ChecklistHeader from "./components/ChecklistHeader";
import TaskForm from "./components/TaskForm";

function ChecklistPage() {
	const t = useTranslations("lists");
	const confirm = useConfirm();
	const tConfirm = useTranslations("common.confirm");
	// A failed action takes the place of the page, like a failed load.
	const [actionError, setActionError] = useState<ErrorKey | null>(null);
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

	// A flatmate may have changed or deleted what the action was about: read the
	// checklists again.
	const fail = (failure: unknown) => {
		setActionError(handleError(failure));
		void queryClient.invalidateQueries({ queryKey: query.queryKey });
	};

	const { submit: addTask, isSending: isAddingTask } = useSubmit({
		read: () => (newTask.trim() ? newTask : null),
		send: async (content) => {
			try {
				const created = await createTask(checklistId, content);
				updateTasks((current) => [...current, created]);
				// The next task may have been typed in the meantime: it stays.
				setNewTask((current) => (current === content ? "" : current));
			} catch (error) {
				fail(error);
			}
		},
	});

	const handleCheckBox = async (idToUpdate: number, state: boolean) => {
		try {
			await updateTask(checklistId, idToUpdate, { done: !state });
			updateTasks((current) =>
				current.map((task) =>
					task.id === idToUpdate ? { ...task, done: !state } : task,
				),
			);
		} catch (error) {
			fail(error);
		}
	};

	const removeTasks = async (taskIds: number[]) => {
		try {
			await deleteTasks(checklistId, taskIds);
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
		if (
			!(await confirm({
				title: t("tasks.deleteAllConfirm.title"),
				text: t("tasks.deleteAllConfirm.text"),
				action: tConfirm("delete"),
			}))
		) {
			return;
		}
		await removeTasks(tasks.map((task) => task.id));
	};

	// The two editions say themselves that they failed, where the text is.
	const saveInPlace = async (save: () => Promise<void>) => {
		try {
			await save();
		} catch (failure) {
			void queryClient.invalidateQueries({ queryKey: query.queryKey });
			throw failure;
		}
	};

	const handleRename = (name: string) =>
		saveInPlace(async () => {
			const saved = await updateChecklistName(checklistId, name);
			updateChecklist(() => saved);
		});

	const handleEditTask = (taskId: number, content: string) =>
		saveInPlace(async () => {
			const saved = await updateTask(checklistId, taskId, { content });
			updateTasks((current) =>
				current.map((task) => (task.id === taskId ? saved : task)),
			);
		});

	if (!data || actionError) {
		return <PageStatus isLoading={isLoading} error={error ?? actionError} />;
	}
	if (!checklist) {
		// Not in what was read a while ago: it may have been created since.
		if (isFetching) return <PageStatus isLoading />;
		notFound();
	}

	return (
		<PageContainer>
			<PageStatus error={error} />
			<Card>
				<CardHeader>
					<ChecklistHeader
						name={checklist.name}
						category={t(`categories.${getCategoryName(checklist.category)}`)}
						onRename={handleRename}
					/>
					<TaskForm
						newTask={newTask}
						isAdding={isAddingTask}
						onTaskChange={setNewTask}
						onTaskAdd={addTask}
					/>
				</CardHeader>
				<div className="md:max-w-xl m-auto">
					<TaskTable
						tasks={tasks}
						onCheckBoxChange={handleCheckBox}
						onEditTask={handleEditTask}
						onDeleteTask={(taskId) => removeTasks([taskId])}
						onDeleteSelectedTasks={() => removeTasks(selectedTasks)}
						onDeleteAllTasks={handleDeleteAllTasks}
						selectedTasks={selectedTasks}
					/>
				</div>
			</Card>
		</PageContainer>
	);
}

export default isAuth(ChecklistPage);
