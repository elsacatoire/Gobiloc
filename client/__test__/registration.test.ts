import { checkRegistration, registrationError } from "@/utils/registration";
import { AxiosError, type AxiosResponse } from "axios";

const valid = {
	username: "jane",
	email: "jane@example.photography",
	password: "Passw0rd!",
	consent: true,
};

const refused = (status: number, data: unknown) =>
	new AxiosError("refused", "ERR_BAD_REQUEST", undefined, undefined, {
		status,
		data,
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
		expect(registrationError(refused(409, { email: ["taken"] }))).toBe(
			"emailTaken",
		);
		expect(registrationError(refused(409, { username: ["taken"] }))).toBe(
			"usernameTaken",
		);
	});

	it("explains a password refused by the server", () => {
		expect(registrationError(refused(400, { password: ["too common"] }))).toBe(
			"passwordRefused",
		);
	});

	it("says when the server does not answer", () => {
		expect(registrationError(new AxiosError("Network Error"))).toBe(
			"serverUnreachable",
		);
	});
});
