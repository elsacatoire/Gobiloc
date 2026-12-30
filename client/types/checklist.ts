import type { Task } from "./task";

// `TodoSerializer`. The flat is the one of the URL.
export type Checklist = {
	// The id of a category (utils/checklistCategories.ts), or null.
	category: number | null;
	id: number;
	name: string;
	updated_at: string;
	tasks: Task[];
};

export type ChecklistDTO = {
	name: string;
	category: number | null;
};
