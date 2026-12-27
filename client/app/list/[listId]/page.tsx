"use client";

import { notFound, useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { handleError } from "@/api/handleError";
import {
	fetchChecklist,
	updateChecklistName,
} from "@/api/services/checklistService";
import { checkTask, createTask, deleteTask } from "@/api/services/taskService";
import { Card, CardHeader } from "@/app/components/ui/card";
import { getCategoryName } from "@/app/enums/ChecklistCategoryEnum";
import type { ErrorKey } from "@/i18n/errors";
import {
	type ChecklistType,
	emptyChecklist,
	errorChecklist,
} from "@/types/ChecklistType";
import type { TaskType } from "@/types/TaskType";
import isAuth from "@/utils/auth/isAuth";
import { useTranslations } from "next-intl";
import TaskTable from "../components/TableTasks";
import ChecklistHeader from "./components/ChecklistHeader";
import TaskForm from "./components/TaskForm";

function ChecklistPage() {
	const t = useTranslations("lists");
	const tCommon = useTranslations("common");
	const tErrors = useTranslations("errors");
	const [currentChecklist, setCurrentChecklist] =
		useState<ChecklistType>(emptyChecklist);
	const [allTasks, setAllTasks] = useState<TaskType[]>([]);
	const [isMissing, setMissing] = useState(false);
	const [isLoading, setLoading] = useState(true);
	const [error, setError] = useState<ErrorKey | null>(null);
	const [isEditing, setEditing] = useState(false);
	const [newChecklistName, setNewChecklistName] = useState("");
	const [newTask, setNewTask] = useState("");

	const params = useParams<{ listId: string }>();
	const currentChecklistId = Number(params.listId);
	const didMountRef = useRef(false);

	useEffect(() => {
		if (didMountRef.current) return;
		didMountRef.current = true;

		const getChecklistData = async () => {
			try {
				setLoading(true);
				const data = Number.isInteger(currentChecklistId)
					? await fetchChecklist(currentChecklistId)
					: null;
				if (!data) {
					setMissing(true);
					return;
				}
				setCurrentChecklist(data);
				setAllTasks(data.tasks || []);
				setNewChecklistName(data.name);
			} catch (error) {
				setError(handleError(error));
			} finally {
				setLoading(false);
			}
		};

		getChecklistData();
	}, [currentChecklistId]);

	const handleTaskAdd = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		if (!newTask.trim()) return;

		try {
			const response = await createTask(currentChecklistId, newTask);
			setAllTasks((prevTasks) => [...prevTasks, response]);
			setNewTask("");
		} catch (error) {
			setError(handleError(error));
		}
	};

	const handleCheckBox = async (idToUpdate: number, state: boolean) => {
		try {
			await checkTask(currentChecklistId, idToUpdate, { done: !state });
			setAllTasks((prevTasks) =>
				prevTasks.map((task) =>
					task.id === idToUpdate ? { ...task, done: !task.done } : task,
				),
			);
		} catch (error) {
			setError(handleError(error));
		}
	};

	const handleDeleteTask = async (taskId: number) => {
		try {
			await deleteTask(currentChecklistId, taskId);
			setAllTasks((prevTasks) =>
				prevTasks.filter((task) => task.id !== taskId),
			);
		} catch (error) {
			setError(handleError(error));
		}
	};

	// The checked tasks, whenever they were checked.
	const selectedTasks = allTasks
		.filter((task) => task.done)
		.map((task) => task.id);

	const handleDeleteSelectedTasks = async () => {
		try {
			await Promise.all(
				selectedTasks.map((taskId) => deleteTask(currentChecklistId, taskId)),
			);
			setAllTasks((prevTasks) =>
				prevTasks.filter((task) => !selectedTasks.includes(task.id)),
			);
		} catch (error) {
			setError(handleError(error));
		}
	};

	const handleDeleteAllTasks = async () => {
		if (!window.confirm(t("tasks.deleteAllConfirm"))) {
			return;
		}
		try {
			await Promise.all(
				allTasks.map((task) => deleteTask(currentChecklistId, task.id)),
			);
			setAllTasks([]);
		} catch (error) {
			setError(handleError(error));
		}
	};

	const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		setNewChecklistName(e.target.value);
	};

	const handleNameSave = async () => {
		if (!newChecklistName.trim()) return;

		try {
			await updateChecklistName(currentChecklistId, newChecklistName);
			setCurrentChecklist((prevList) =>
				prevList ? { ...prevList, name: newChecklistName } : errorChecklist,
			);
			setEditing(false);
		} catch (error) {
			setError(handleError(error));
		}
	};

	if (isMissing) notFound();
	if (isLoading) return <p>{tCommon("loading")}</p>;
	if (error)
		return <p>{tCommon("errorMessage", { message: tErrors(error) })}</p>;

	return (
		<div className="flex flex-col">
			<Card className="md:max-w-4xl w-full mx-auto">
				<CardHeader>
					<ChecklistHeader
						isEditing={isEditing}
						newChecklistName={newChecklistName}
						category={t(
							`categories.${getCategoryName(currentChecklist.category)}`,
						)}
						onNameChange={handleNameChange}
						onSave={handleNameSave}
						onCancel={() => setEditing(false)}
						onEdit={() => setEditing(true)}
					/>
					<TaskForm
						newTask={newTask}
						onTaskChange={setNewTask}
						onTaskAdd={handleTaskAdd}
					/>
				</CardHeader>
				<div className="md:max-w-xl m-auto">
					<TaskTable
						tasks={allTasks}
						onCheckBoxChange={handleCheckBox}
						onDeleteTask={handleDeleteTask}
						onDeleteSelectedTasks={handleDeleteSelectedTasks}
						onDeleteAllTasks={handleDeleteAllTasks}
						selectedTasks={selectedTasks}
					/>
				</div>
			</Card>
		</div>
	);
}

export default isAuth(ChecklistPage);
