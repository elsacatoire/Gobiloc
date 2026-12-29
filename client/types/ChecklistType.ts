import type { TaskType } from "./TaskType";

// A checklist as the API sends it (`TodoSerializer`). The flat is not in the
// answer: it is the one of the URL.
export type ChecklistType = {
	// The id of a category (app/enums/ChecklistCategoryEnum.ts), or null.
	category: number | null;
	id: number;
	name: string;
	updated_at: string;
	tasks: TaskType[];
};

// What the API accepts to create a checklist.
export type ChecklistDTO = {
	name: string;
	category: number | null;
};
