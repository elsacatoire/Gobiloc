import type { Locale, WritingStyle } from "@/i18n/config";

// The diets and the statuses of the API (server/api/models/user_model.py).
export const diets = [
	"omnivore",
	"flexitarian",
	"vegetarian",
	"vegan",
	"pescatarian",
	"other",
] as const;
export type Diet = (typeof diets)[number];

export const userStatuses = ["do_not_disturb", "away"] as const;
export type UserStatus = (typeof userStatuses)[number];

// The optional data of a profile. Null: the user has not given it.
export type ProfileDetails = {
	gender: string | null;
	gender_hidden: boolean;
	pronouns: string | null;
	pronouns_hidden: boolean;
	diet: Diet | null;
	diet_hidden: boolean;
	status: UserStatus | null;
	// The day the user comes back (YYYY-MM-DD), with the status "away" only.
	away_until: string | null;
};

export type UserType = Partial<ProfileDetails> & {
	username: string;
	email: string;
	date_joined: string;
	flat_share_id: number | null;
	user_id: number;
	avatar?: string;
	// The choices kept in the account; null until the user chooses.
	language?: Locale | null;
	writing_style?: WritingStyle | null;
};
