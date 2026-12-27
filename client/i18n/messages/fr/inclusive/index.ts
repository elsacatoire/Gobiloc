import type { MessagesOverlay } from "../..";

// The inclusive variant of French: only the texts that differ from the base
// catalog, one file per namespace that has some (./home.json holds the keys of
// ../home.json that change). Import each file here and add it to the object.
//
// No text has an inclusive form yet: the variant shows the base catalog.
const overlay: MessagesOverlay = {};

export default overlay;
