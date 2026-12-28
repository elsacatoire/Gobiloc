import type { TaskType } from "./TaskType";

export type ChecklistType = {
	category: number;
	flat_share_id: number;
	id: number;
	name: string;
	updateDate: string;
	tasks: TaskType[];
};

export type ChecklistDTO = {
	flat_share: number;
	name: string;
	category: null | string;
};
