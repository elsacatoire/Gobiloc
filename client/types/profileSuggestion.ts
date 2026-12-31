import type { Locale } from "@/i18n/config";

// Same list as in server/api/models/profile_suggestion_model.py.
export const suggestionKinds = [
	"diet",
	"allergen",
	"gender",
	"pronouns",
] as const;
export type SuggestionKind = (typeof suggestionKinds)[number];

// The longest text the API accepts.
export const SUGGESTION_TEXT_MAX_LENGTH = 100;

export type ProfileSuggestion = {
	kind: SuggestionKind;
	text: string;
	// The language the suggestion is written in: the one of the interface.
	language?: Locale;
};
