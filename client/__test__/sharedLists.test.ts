import { readFileSync } from "node:fs";
import path from "node:path";
import { locales, writingStyles } from "@/i18n/config";
import { allergens, diets, userStatuses } from "@/types/UserType";
import { AVATARS, DEFAULT_AVATAR } from "@/utils/avatar";

// The lists the client and the API both keep by hand. The one list is the
// `<NAME>_CHOICES` of server/api/models/user_model.py: the API refuses any
// other value, and a value missing here could not be chosen.
const file = path.join(__dirname, "../../server/api/models/user_model.py");
const model = readFileSync(file, "utf8");

// The values of a list of choices, in its order: the first item of each
// `(value, label)` pair. A value written as a constant (`STATUS_AWAY`) is
// read from its own line (`STATUS_AWAY = "away"`).
const apiChoices = (name: string): string[] => {
	const list = new RegExp(`^${name} = \\[([^\\]]*)\\]`, "m").exec(model);
	if (!list) {
		throw new Error(`${name} is not in user_model.py`);
	}
	return [...list[1].matchAll(/\(\s*(?:"([^"]+)"|([A-Z_]+))\s*,/g)].map(
		([, text, constant]) => {
			if (text !== undefined) {
				return text;
			}
			const value = new RegExp(`^${constant} = "([^"]+)"`, "m").exec(model);
			if (!value) {
				throw new Error(`${constant} is not in user_model.py`);
			}
			return value[1];
		},
	);
};

describe("the lists shared with the API", () => {
	it.each([
		["avatars", "AVATAR_CHOICES", Object.keys(AVATARS)],
		["diets", "DIET_CHOICES", [...diets]],
		["allergens", "ALLERGEN_CHOICES", [...allergens]],
		["statuses", "STATUS_CHOICES", [...userStatuses]],
		["languages", "LANGUAGE_CHOICES", [...locales]],
		["writing styles", "WRITING_STYLE_CHOICES", [...writingStyles]],
	])("%s are the ones of the API", (_name, choices, clientValues) => {
		expect(apiChoices(choices)).toEqual(clientValues);
	});

	it("reads a value written as a constant", () => {
		expect(apiChoices("STATUS_CHOICES")).toEqual(["do_not_disturb", "away"]);
	});

	// The API gives the first avatar of its list to a new account.
	it("have the same default avatar", () => {
		expect(apiChoices("AVATAR_CHOICES")[0]).toBe(DEFAULT_AVATAR);
	});
});
