import type { ChecklistType } from "@/types/ChecklistType";

// A checklist without category and without task.
export const aChecklist = (
	overrides: Partial<ChecklistType> = {},
): ChecklistType => ({
	id: 1,
	name: "Courses",
	category: null,
	updateDate: "2026-12-24T10:00:00Z",
	tasks: [],
	...overrides,
});
