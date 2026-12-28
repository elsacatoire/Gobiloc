import type { Allergen, Diet, UserStatus } from "./UserType";

// What the members of a flat read about each other. An item the flatmate has
// not given, or hides, is not there at all.
export type FlatmateType = {
	id: number;
	username: string;
	// The key of the picture the flatmate chose (utils/avatar.ts).
	avatar?: string;
	gender?: string;
	pronouns?: string;
	diet?: Diet;
	allergens?: Allergen[];
	status?: UserStatus;
	// The last day the flatmate is away (YYYY-MM-DD), with the status "away".
	// The API leaves the status out once that day is over.
	away_until?: string;
};

export type FlatType = {
	id: number;
	name: string;
	description: string | null;
	users: FlatmateType[];
};

// An invitation as the API sends it (`InvitationSerializer`).
export type FlatInviteType = {
	// The username of the flatmate who invites.
	invited_by: string;
	flat_share: number;
	code: string;
	created_at: string;
	// The code is refused after this date and time (ISO 8601).
	expires_at: string;
};
