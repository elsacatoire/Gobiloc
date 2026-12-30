import type { Checklist } from "@/types/checklist";

// A copy of the checklists, the one renamed or created last first.
export const latestFirst = (checklists: Checklist[]): Checklist[] =>
	[...checklists].sort(
		(a, b) =>
			new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
	);
