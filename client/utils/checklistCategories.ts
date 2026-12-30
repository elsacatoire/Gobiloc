// Same list as `TodoCategory` in server/api/models/todo_model.py. A name is the
// key of its text: t(`categories.${name}`).
export const checklistCategories = [
	"grocery",
	"cleaning",
	"shopping",
	"tasklist",
	"other",
] as const;

export type ChecklistCategory = (typeof checklistCategories)[number];
