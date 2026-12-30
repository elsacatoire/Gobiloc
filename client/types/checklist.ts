import type { Task } from "./task";

// A checklist as the API sends it (`TodoSerializer`). The flat is not in the
// answer: it is the one of the URL.
export type Checklist = {
	// The id of a category (utils/checklistCategories.ts), or null.
	category: number | null;
	id: number;
	name: string;
	updated_at: string;
	tasks: Task[];
};

// What the API accepts to create a checklist.
export type ChecklistDTO = {
	name: string;
	category: number | null;
};
