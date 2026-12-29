import { readFileSync } from "node:fs";
import path from "node:path";
import { locales, writingStyles } from "@/i18n/config";
import { allergens, diets, userStatuses } from "@/types/UserType";
import { AVATARS, DEFAULT_AVATAR } from "@/utils/avatar";

// The lists the client and the API both keep by hand. The one list is the
// class of choices of server/api/models/user_model.py: the API refuses any
// other value, and a value missing here could not be chosen.
const file = path.join(__dirname, "../../server/api/models/user_model.py");
const model = readFileSync(file, "utf8");

// The values of a class of choices, in its order: `VEGAN = "vegan", "Vegan"`.
const apiChoices = (name: string): string[] => {
	const choices = new RegExp(
		`^class ${name}\\(models\\.TextChoices\\):\\n((?:    .*\\n|\\n(?!\\n))*)`,
		"m",
	).exec(model);
	if (!choices) {
		throw new Error(`${name} is not in user_model.py`);
	}
	return [...choices[1].matchAll(/^ {4}[A-Z_0-9]+ = "([^"]+)",/gm)].map(
		([, value]) => value,
	);
};

describe("the lists shared with the API", () => {
	it.each([
		["avatars", "Avatar", Object.keys(AVATARS)],
		["diets", "Diet", [...diets]],
		["allergens", "Allergen", [...allergens]],
		["statuses", "UserStatus", [...userStatuses]],
		["languages", "Language", [...locales]],
		["writing styles", "WritingStyle", [...writingStyles]],
	])("%s are the ones of the API", (_name, choices, clientValues) => {
		expect(apiChoices(choices)).toEqual(clientValues);
	});

	// The API gives the first avatar of its list to a new account.
	it("have the same default avatar", () => {
		expect(apiChoices("Avatar")[0]).toBe(DEFAULT_AVATAR);
	});
});
