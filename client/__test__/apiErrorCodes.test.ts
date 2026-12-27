import { readFileSync } from "node:fs";
import path from "node:path";
import { apiErrorKeys } from "@/api/apiError";

// The list of the codes of the API, written by `make -C server error-codes`
// from server/api/errors.py. A test of the API fails when it is out of date.
const file = path.join(__dirname, "../../server/api/error_codes.json");
const apiCodes: string[] = JSON.parse(readFileSync(file, "utf8"));
const translated = Object.keys(apiErrorKeys);

describe("the codes of the API errors", () => {
	it("reads the list of the API", () => {
		expect(apiCodes.length).toBeGreaterThan(0);
		expect(apiCodes).toContain("validation_error");
	});

	// A code with no entry would be shown with the message of its status, and
	// nobody would notice: add it to apiErrorKeys (client/api/apiError.ts).
	it("all have a text in the client", () => {
		expect(apiCodes.filter((code) => !translated.includes(code))).toEqual([]);
	});

	// An entry for a code the API does not have is a typo or a leftover.
	it("are the only ones the client translates", () => {
		expect(translated.filter((code) => !apiCodes.includes(code))).toEqual([]);
	});
});
