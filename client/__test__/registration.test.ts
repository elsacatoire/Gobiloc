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
		[{ username: "  " }, "Veuillez choisir un nom."],
		[{ email: "jane@example" }, "Veuillez entrer une adresse email valide."],
		[
			{ password: "short1!" },
			"Le mot de passe doit contenir au moins 8 caractères.",
		],
		[
			{ password: "1234567890" },
			"Le mot de passe ne peut pas contenir uniquement des chiffres.",
		],
	])("refuses %j", (change, message) => {
		expect(checkRegistration({ ...valid, ...change })).toBe(message);
	});

	it("asks for the consent", () => {
		expect(checkRegistration({ ...valid, consent: false })).toContain(
			"conditions générales",
		);
	});
});

describe("registrationError", () => {
	it("has its own message for a duplicate email and a duplicate name", () => {
		expect(registrationError(refused(409, { email: ["taken"] }))).toBe(
			"Un compte existe déjà avec cette adresse email.",
		);
		expect(registrationError(refused(409, { username: ["taken"] }))).toBe(
			"Ce nom est déjà pris.",
		);
	});

	it("explains a password refused by the server", () => {
		expect(
			registrationError(refused(400, { password: ["too common"] })),
		).toContain("trop courant");
	});

	it("says when the server does not answer", () => {
		expect(registrationError(new AxiosError("Network Error"))).toContain(
			"Le serveur ne répond pas",
		);
	});
});
