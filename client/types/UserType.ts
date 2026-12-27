import type { Locale, WritingStyle } from "@/i18n/config";

export type UserType = {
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
