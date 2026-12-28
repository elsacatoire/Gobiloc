import about from "./about.json";
import auth from "./auth.json";
import budget from "./budget.json";
import common from "./common.json";
import documents from "./documents.json";
import errors from "./errors.json";
import home from "./home.json";
import legal from "./legal.json";
import lists from "./lists.json";
import profile from "./profile.json";

// One file per namespace: a component reads its texts with
// useTranslations("<namespace>").
const messages = {
	about,
	auth,
	budget,
	common,
	documents,
	errors,
	home,
	legal,
	lists,
	profile,
};

export default messages;
