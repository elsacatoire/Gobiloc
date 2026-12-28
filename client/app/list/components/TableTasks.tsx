"use client";

import { Button } from "@/app/components/ui/button";
import { Checkbox } from "@/app/components/ui/checkbox";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/app/components/ui/table";
import type { TaskType } from "@/types/TaskType";
import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";

type TaskTableProps = {
	tasks: TaskType[];
	onCheckBoxChange: (idToUpdate: number, state: boolean) => void;
	onDeleteTask: (taskId: number) => void;
	onDeleteSelectedTasks: () => void;
	onDeleteAllTasks: () => void;
	selectedTasks: number[];
};

// A component of its own: when a task changes, only its row is rendered again.
const TaskRow = ({
	task,
	onCheckBoxChange,
	onDeleteTask,
}: { task: TaskType } & Pick<
	TaskTableProps,
	"onCheckBoxChange" | "onDeleteTask"
>) => {
	const t = useTranslations("lists");
	return (
		<TableRow>
			<TableCell className="font-medium">
				<Checkbox
					aria-label={task.content}
					checked={task.done}
					onCheckedChange={() => onCheckBoxChange(task.id, task.done)}
				/>
			</TableCell>
			<TableCell className="text-left">{task.content}</TableCell>
			<TableCell className="text-right">
				<Button
					variant="ghost"
					size="icon"
					aria-label={t("tasks.deleteLabel", { content: task.content })}
					onClick={() => onDeleteTask(task.id)}
				>
					<Trash2 color="darkred" className="h-5 w-5" />
				</Button>
			</TableCell>
		</TableRow>
	);
};

const TaskTable: React.FC<TaskTableProps> = ({
	tasks,
	onCheckBoxChange,
	onDeleteTask,
	onDeleteSelectedTasks,
	onDeleteAllTasks,
	selectedTasks,
}) => {
	const t = useTranslations("lists");
	return (
		<div>
			<Table className="rounded md:border">
				<TableHeader>
					<TableRow>
						<TableHead>{t("tasks.doneHeader")}</TableHead>
						<TableHead className="justify-center">
							{t("tasks.taskHeader")}
						</TableHead>
						<TableHead className="text-right">
							{t("tasks.actionHeader")}
						</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody className="overflow-auto">
					{tasks.map((task) => (
						<TaskRow
							key={task.id}
							task={task}
							onCheckBoxChange={onCheckBoxChange}
							onDeleteTask={onDeleteTask}
						/>
					))}
				</TableBody>
			</Table>
			<div className="bg-slate-50 rounded-b-lg flex flex-wrap items-center justify-center gap-x-5 gap-y-1 p-3">
				<Button
					variant="default"
					className="flex gap-1"
					onClick={onDeleteSelectedTasks}
					disabled={selectedTasks.length === 0}
				>
					<Trash2 color="white" className="h-5 w-5 m-1" />
					<span> {t("tasks.deleteSelected")}</span>
				</Button>
				<Button
					variant="destructive"
					className="flex gap-1"
					onClick={onDeleteAllTasks}
					disabled={tasks.length === 0}
				>
					<Trash2 color="white" className="h-5 w-5 m-1" />
					<span> {t("tasks.deleteAll")}</span>
				</Button>
			</div>
		</div>
	);
};

export default TaskTable;
