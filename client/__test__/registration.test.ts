import { checkRegistration, registrationError } from "@/utils/registration";
import { AxiosError, type AxiosResponse } from "axios";

const valid = {
	username: "jane",
	email: "jane@example.photography",
	password: "Passw0rd!",
	consent: true,
};

// An answer of the API that refuses these fields.
const refused = (status: number, fields: string[]) =>
	new AxiosError("refused", "ERR_BAD_REQUEST", undefined, undefined, {
		status,
		data: {
			code: "validation_error",
			detail: "Invalid input.",
			errors: fields.map((field) => ({ field, code: "invalid", detail: "" })),
		},
	} as AxiosResponse);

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
		expect(registrationError(refused(409, ["email"]))).toBe("emailTaken");
		expect(registrationError(refused(409, ["username"]))).toBe("usernameTaken");
	});

	it("explains a password refused by the server", () => {
		expect(registrationError(refused(400, ["password"]))).toBe(
			"passwordRefused",
		);
	});

	it("says when the server does not answer", () => {
		expect(registrationError(new AxiosError("Network Error"))).toBe(
			"serverUnreachable",
		);
	});
});
