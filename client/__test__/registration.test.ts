import { checkRegistration, registrationError } from "@/utils/registration";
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
