import type { ChecklistCategory } from "@/utils/checklistCategories";
import type { Task } from "./task";

// `TodoSerializer`. The flat is the one of the URL.
export type Checklist = {
	category: ChecklistCategory;
	id: number;
	name: string;
	updated_at: string;
	tasks: Task[];
};

export type ChecklistDTO = {
	name: string;
	category?: ChecklistCategory;
};
