import type { FlatType, FlatmateType } from "@/types/FlatType";

// A flatmate who shares nothing but a name and a picture.
export const aFlatmate = (
	overrides: Partial<FlatmateType> = {},
): FlatmateType => ({
	id: 7,
	username: "sam",
	avatar: "avatar3",
	...overrides,
});

export const aFlat = (overrides: Partial<FlatType> = {}): FlatType => ({
	id: 2,
	name: "Rue Malbec",
	description: null,
	users: [aFlatmate()],
	...overrides,
});
