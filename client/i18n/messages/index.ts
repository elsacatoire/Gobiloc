import type { Locale } from "../config";
import fr from "./fr";

// French is the reference: its keys are the keys every language must have.
export type Messages = typeof fr;

const catalogs: Record<Locale, Messages> = { fr };

export const getMessages = (locale: Locale): Messages => catalogs[locale];
