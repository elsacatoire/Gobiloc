import type { Diet, UserStatus } from "./UserType";

// What the members of a flat read about each other. An item the flatmate has
// not given, or hides, is not there at all.
export type FlatmateType = {
	id: number;
	username: string;
	gender?: string;
	pronouns?: string;
	diet?: Diet;
	status?: UserStatus;
	// The day the flatmate comes back (YYYY-MM-DD), with the status "away".
	away_until?: string;
};

export type FlatType = {
	id: number;
	name: string;
	description: string;
	users: FlatmateType[];
};

export type FlatInviteType = {
	inivited_by: string;
	flat_share: number;
	code: string;
	created_at: string;
};
