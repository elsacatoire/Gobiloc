import type { MessagesOverlay } from "../..";
import common from "./common.json";
import home from "./home.json";

// The inclusive variant of French: only the texts that differ from the base
// catalog, one file per namespace that has some (./home.json holds the keys of
// ../home.json that change). Import each file here and add it to the object.
//
// The forms to use are in docs/i18n.md ("Inclusive French").
const overlay: MessagesOverlay = { common, home };

export default overlay;
