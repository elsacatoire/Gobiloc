import type { Allergen, Diet, UserStatus } from "./user";

// An item the flatmate has not given, or hides, is not there at all.
export type Flatmate = {
	id: number;
	username: string;
	// The key of the picture the flatmate chose (utils/avatar.ts).
	avatar?: string;
	gender?: string;
	pronouns?: string;
	diet?: Diet;
	allergens?: Allergen[];
	status?: UserStatus;
	// YYYY-MM-DD, with the status "away". The API leaves both out once that day is over.
	away_until?: string;
};

export type Flat = {
	id: number;
	name: string;
	description: string | null;
	users: Flatmate[];
};

// `InvitationSerializer`.
export type FlatInvite = {
	// The username of the flatmate who invites.
	invited_by: string;
	flat_share: number;
	code: string;
	created_at: string;
	// The code is refused after this date and time (ISO 8601).
	expires_at: string;
};
