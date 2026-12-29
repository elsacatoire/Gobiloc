import type { ChecklistType } from "@/types/ChecklistType";

// A copy of the checklists, the one renamed or created last first.
export const latestFirst = (checklists: ChecklistType[]): ChecklistType[] =>
	[...checklists].sort(
		(a, b) =>
			new Date(b.updateDate).getTime() - new Date(a.updateDate).getTime(),
	);
