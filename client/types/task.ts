export type Task = {
	id: number;
	todo: number;
	done: boolean;
	content: string;
};

// The checklist is the one of the URL.
export type TaskChanges = Partial<Pick<Task, "content" | "done">>;
