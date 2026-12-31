import type { Checklist } from "@/types/checklist";

// A checklist without category and without task.
export const aChecklist = (overrides: Partial<Checklist> = {}): Checklist => ({
	id: 1,
	name: "Courses",
	category: null,
	updated_at: "2026-12-24T10:00:00Z",
	tasks: [],
	...overrides,
});
