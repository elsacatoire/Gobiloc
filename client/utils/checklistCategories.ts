// The names of the categories, by the id they have in the API. A name is the key
// of its text: t(`categories.${name}`) in the "lists" namespace.
export const checklistCategories = {
	1: "grocery",
	2: "cleaning",
	3: "shopping",
	4: "tasklist",
	5: "other",
} as const;

type CategoryId = keyof typeof checklistCategories;
type CategoryName = (typeof checklistCategories)[CategoryId];

const isCategoryId = (id: number): id is CategoryId =>
	id in checklistCategories;

export const categoryName = (id: number | null): CategoryName =>
	id !== null && isCategoryId(id) ? checklistCategories[id] : "other";
