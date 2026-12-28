// The value of a category is the key of its name: t(`categories.${value}`)
// in the "lists" namespace.
export enum ChecklistCategory {
	GROCERY = "grocery",
	CLEANING = "cleaning",
	SHOPPING = "shopping",
	TASKLIST = "tasklist",
	OTHER = "other",
}

export const categoryMap: { [key: number]: ChecklistCategory } = {
	1: ChecklistCategory.GROCERY,
	2: ChecklistCategory.CLEANING,
	3: ChecklistCategory.SHOPPING,
	4: ChecklistCategory.TASKLIST,
	5: ChecklistCategory.OTHER,
};

// The category of an id; its value is the key of its name.
export function getCategoryName(categoryId: number | null): ChecklistCategory {
	return categoryId !== null
		? categoryMap[categoryId] || ChecklistCategory.OTHER
		: ChecklistCategory.OTHER;
}

// The id of a category, as the API takes it.
export function getCategoryId(categoryName: ChecklistCategory): number | null {
	const entry = Object.entries(categoryMap).find(
		([, value]) => value === categoryName,
	);
	return entry ? Number(entry[0]) : null;
}
