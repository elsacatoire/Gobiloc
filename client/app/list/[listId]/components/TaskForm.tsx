"use client";

import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { useTranslations } from "next-intl";
import type { SubmitEvent } from "react";

interface TaskFormProps {
	newTask: string;
	isAdding: boolean;
	onTaskChange: (value: string) => void;
	onTaskAdd: (e: SubmitEvent<HTMLFormElement>) => void;
}

const TaskForm = ({
	newTask,
	isAdding,
	onTaskChange,
	onTaskAdd,
}: TaskFormProps) => {
	const t = useTranslations("lists");
	return (
		<form onSubmit={onTaskAdd}>
			<div className="flex flex-row gap-2 md:max-w-xl m-auto">
				<Input
					aria-label={t("taskForm.inputLabel")}
					type="text"
					value={newTask}
					onChange={(e) => onTaskChange(e.target.value)}
					placeholder={t("taskForm.placeholder")}
				/>
				<Button
					className="md:w-1/3"
					variant="default"
					type="submit"
					disabled={isAdding}
				>
					{t("taskForm.submit")}
				</Button>
			</div>
		</form>
	);
};

export default TaskForm;
