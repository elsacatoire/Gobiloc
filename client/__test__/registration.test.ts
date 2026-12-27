import { emptyProfileItems } from "@/types/UserType";
import {
	checkRegistration,
	onlyOptionsRefused,
	registrationError,
	registrationOptions,
} from "@/utils/registration";
import { AxiosError } from "axios";
import { apiError } from "./helpers/apiError";

const valid = {
	username: "jane",
	email: "jane@example.photography",
	password: "Passw0rd!",
	consent: true,
};

describe("checkRegistration", () => {
	it("accepts a password with a special character and a long domain ending", () => {
		expect(checkRegistration(valid)).toBeNull();
	});

	it.each([
		[{ username: "  " }, "usernameRequired"],
		[{ email: "jane@example" }, "emailInvalid"],
		[{ password: "short1!" }, "passwordTooShort"],
		[{ password: "1234567890" }, "passwordNumeric"],
	])("refuses %j", (change, key) => {
		expect(checkRegistration({ ...valid, ...change })).toBe(key);
	});

	it("asks for the consent", () => {
		expect(checkRegistration({ ...valid, consent: false })).toBe(
			"consentRequired",
		);
	});
});

describe("registrationError", () => {
	it("has its own message for a duplicate email and a duplicate name", () => {
		expect(
			registrationError(apiError(409, "validation_error", ["email_taken"])),
		).toBe("emailTaken");
		expect(
			registrationError(apiError(409, "validation_error", ["username_taken"])),
		).toBe("usernameTaken");
	});

	it.each([
		["password_too_short", "passwordTooShort"],
		["password_too_common", "passwordTooCommon"],
		["password_entirely_numeric", "passwordNumeric"],
		["password_too_similar", "passwordTooSimilar"],
	])("explains a password refused by the server: %s", (code, key) => {
		expect(registrationError(apiError(400, "validation_error", [code]))).toBe(
			key,
		);
	});

	it("reads the code, not the status", () => {
		expect(
			registrationError(apiError(400, "validation_error", ["email_taken"])),
		).toBe("emailTaken");
		expect(registrationError(apiError(400, "throttled"))).toBe(
			"tooManyAttempts",
		);
	});

	it("falls back to the message of the status for an unknown code", () => {
		expect(registrationError(apiError(429, "brand_new_code"))).toBe(
			"tooManyAttempts",
		);
		expect(registrationError(apiError(400, "brand_new_code"))).toBe(
			"registrationFailed",
		);
	});

	it("says when the server does not answer", () => {
		expect(registrationError(new AxiosError("Network Error"))).toBe(
			"serverUnreachable",
		);
	});
});

describe("registrationOptions", () => {
	it("sends nothing for a form left as it is", () => {
		expect(registrationOptions(emptyProfileItems, null, null)).toEqual({});
	});

	it("sends only what the user gave or changed", () => {
		expect(
			registrationOptions(
				{
					...emptyProfileItems,
					gender: "  ",
					gender_hidden: false,
					pronouns: " iel ",
					allergens: ["milk"],
				},
				null,
				"inclusive",
			),
		).toEqual({
			gender_hidden: false,
			pronouns: "iel",
			allergens: ["milk"],
			writing_style: "inclusive",
		});
	});

	it("sends a language only when the user chose one", () => {
		expect(registrationOptions(emptyProfileItems, "en", null)).toEqual({
			language: "en",
		});
	});
});

describe("onlyOptionsRefused", () => {
	const options = { pronouns: "iel", allergens: ["milk" as const] };

	it("is true when every refused field is an optional one that was sent", () => {
		expect(
			onlyOptionsRefused(
				apiError(400, "validation_error", ["max_length"], "pronouns"),
				options,
			),
		).toBe(true);
		expect(
			onlyOptionsRefused(
				apiError(400, "validation_error", ["invalid_choice"], "allergens.0"),
				options,
			),
		).toBe(true);
	});

	it.each([
		["a required field", apiError(400, "validation_error", ["blank"], "email")],
		["no field", apiError(400, "validation_error", ["invalid"], null)],
		["no reason", apiError(400, "validation_error")],
		["a conflict", apiError(409, "validation_error", ["email_taken"], "email")],
		["too many attempts", apiError(429, "throttled")],
		["no answer", new Error("Network Error")],
	])("is false for %s", (_name, error) => {
		expect(onlyOptionsRefused(error, options)).toBe(false);
	});

	it("is false when nothing optional was sent", () => {
		expect(
			onlyOptionsRefused(
				apiError(400, "validation_error", ["max_length"], "pronouns"),
				{},
			),
		).toBe(false);
	});
});
