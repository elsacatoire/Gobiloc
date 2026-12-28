export type TaskType = {
	id: number;
	todo: number;
	done: boolean;
	content: string;
};

// What the API accepts to change a task. The checklist is the one of the URL.
export type TaskChanges = Partial<Pick<TaskType, "content" | "done">>;
