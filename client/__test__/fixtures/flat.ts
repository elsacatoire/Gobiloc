import type { Flat, Flatmate } from "@/types/flat";

// A flatmate who shares nothing but a name and a picture.
export const aFlatmate = (overrides: Partial<Flatmate> = {}): Flatmate => ({
	id: 7,
	username: "sam",
	avatar: "avatar3",
	...overrides,
});

export const aFlat = (overrides: Partial<Flat> = {}): Flat => ({
	id: 2,
	name: "Rue Malbec",
	description: null,
	users: [aFlatmate()],
	...overrides,
});
