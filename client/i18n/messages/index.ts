import {
	type InclusiveLocale,
	type Locale,
	type WritingStyle,
	defaultWritingStyle,
	hasInclusiveVariant,
} from "../config";
import en from "./en";
import fr from "./fr";
import frInclusive from "./fr/inclusive";
import { type Overlay, mergeCatalog } from "./merge";

// French is the reference: its keys are the keys every language must have.
export type Messages = typeof fr;

// An inclusive variant: only the texts that differ from the base catalog.
export type MessagesOverlay = Overlay<Messages>;

const catalogs: Record<Locale, Messages> = { fr, en };

// One overlay per language of inclusiveLocales (i18n/config.ts).
export const inclusiveOverlays: Record<InclusiveLocale, MessagesOverlay> = {
	fr: frInclusive,
};

// Merged once per language, not at each render.
const inclusiveCatalogs = new Map<Locale, Messages>();

// The texts of a language in a writing style. The style is ignored for a
// language that has no inclusive variant: it gets its base catalog.
export const getMessages = (
	locale: Locale,
	style: WritingStyle = defaultWritingStyle,
): Messages => {
	if (style !== "inclusive" || !hasInclusiveVariant(locale)) {
		return catalogs[locale];
	}

	let messages = inclusiveCatalogs.get(locale);
	if (!messages) {
		messages = mergeCatalog(catalogs[locale], inclusiveOverlays[locale]);
		inclusiveCatalogs.set(locale, messages);
	}
	return messages;
};
