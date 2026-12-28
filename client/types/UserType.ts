import type { Locale, WritingStyle } from "@/i18n/config";

// The diets, the allergens and the statuses of the API
// (server/api/models/user_model.py; a test compares the lists).
export const diets = [
	"omnivore",
	"flexitarian",
	"vegetarian",
	"vegan",
	"pescatarian",
	"other",
] as const;
export type Diet = (typeof diets)[number];

// The 14 allergens of EU regulation 1169/2011, in its order.
export const allergens = [
	"gluten",
	"crustaceans",
	"eggs",
	"fish",
	"peanuts",
	"soybeans",
	"milk",
	"nuts",
	"celery",
	"mustard",
	"sesame",
	"sulphites",
	"lupin",
	"molluscs",
] as const;
export type Allergen = (typeof allergens)[number];

export const userStatuses = ["do_not_disturb", "away"] as const;
export type UserStatus = (typeof userStatuses)[number];

// The optional items of a profile that the user can hide from their flatmates
// (`<item>_hidden`). Null, or an empty list: the user has not given it. Gender
// is hidden unless the user shows it; the others are shown unless hidden.
export type ProfileItems = {
	gender: string | null;
	gender_hidden: boolean;
	pronouns: string | null;
	pronouns_hidden: boolean;
	diet: Diet | null;
	diet_hidden: boolean;
	allergens: Allergen[];
	allergens_hidden: boolean;
};
export type ProfileItem = "gender" | "pronouns" | "diet" | "allergens";

// What the API gives to an account that has said nothing.
export const emptyProfileItems: ProfileItems = {
	gender: null,
	gender_hidden: true,
	pronouns: null,
	pronouns_hidden: false,
	diet: null,
	diet_hidden: false,
	allergens: [],
	allergens_hidden: false,
};

// The optional data of a profile: the items and the status.
export type ProfileDetails = ProfileItems & {
	status: UserStatus | null;
	// The last day of the absence (YYYY-MM-DD), with the status "away" only.
	// The API ends the status by itself the day after.
	away_until: string | null;
};

// The logged-in user as the API sends them (`UserSerializer`). The id is not
// in the answer: it is in the token (`DecodedToken.user_id`).
export type UserType = Partial<ProfileDetails> & {
	username: string;
	email: string;
	date_joined: string;
	flat_share_id: number | null;
	avatar?: string;
	// The choices kept in the account; null until the user chooses.
	language?: Locale | null;
	writing_style?: WritingStyle | null;
};
