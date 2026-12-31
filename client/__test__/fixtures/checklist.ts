import type { Checklist } from "@/types/checklist";

// A checklist without task.
export const aChecklist = (overrides: Partial<Checklist> = {}): Checklist => ({
	id: 1,
	name: "Courses",
	category: "other",
	updated_at: "2026-12-24T10:00:00Z",
	tasks: [],
	...overrides,
});
