import { RegisterCard } from "@/app/components/customsComponents/auth/RegisterCard";
import AuthContext from "@/context/AuthContext";
import apiClient from "@/utils/api";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { AxiosError, type AxiosResponse } from "axios";
import { apiError } from "./helpers/apiError";
import { clearCookies } from "./helpers/cookies";
import { renderWithIntl } from "./helpers/render";
import "./helpers/resizeObserver";

const push = jest.fn();
const refresh = jest.fn();
const login = jest.fn();

jest.mock("next/navigation", () => ({
	useRouter: () => ({ push, refresh }),
}));
jest.mock("@/utils/api", () => ({
	__esModule: true,
	default: { post: jest.fn() },
}));

const post = apiClient.post as jest.Mock;

// The input or the select of a label (an item of the optional part also has
// a group of the same name).
const field = (label: string) =>
	screen.getByLabelText(label, { selector: "input, select" });
const fill = (label: string, value: string) =>
	fireEvent.change(field(label), { target: { value } });
const submit = () =>
	fireEvent.click(screen.getByRole("button", { name: "Créer mon compte" }));
const fillAll = () => {
	fill("Pseudo", "jane");
	fill("E-mail", "jane@example.org");
	fill("Mot de passe", "Passw0rd!");
	fireEvent.click(screen.getByRole("checkbox", { name: /J’accepte/ }));
};

const optionsToggle = () =>
	screen.getByRole("button", {
		name: "Personnaliser mon compte (facultatif)",
	});
const account = {
	username: "jane",
	email: "jane@example.org",
	password: "Passw0rd!",
};

beforeEach(() => {
	clearCookies();
	renderWithIntl(
		<AuthContext.Provider
			value={{
				user: null,
				flatshare: null,
				login,
				logoutUser: jest.fn(),
				refreshUserData: jest.fn(),
				curentUserId: null,
				isReady: true,
			}}
		>
			<RegisterCard />
		</AuthContext.Provider>,
	);
});

describe("RegisterCard", () => {
	it("creates the account, then logs in with it", async () => {
		post.mockResolvedValue({ data: {} });
		login.mockResolvedValue(null);

		fillAll();
		submit();

		await waitFor(() =>
			expect(login).toHaveBeenCalledWith("jane@example.org", "Passw0rd!"),
		);
		expect(post).toHaveBeenCalledWith("/user/", {
			username: "jane",
			email: "jane@example.org",
			password: "Passw0rd!",
		});
		expect(push).not.toHaveBeenCalled();
	});

	it("opens the login page when the automatic login fails", async () => {
		post.mockResolvedValue({ data: {} });
		login.mockResolvedValue("tooManyAttempts");

		fillAll();
		submit();

		await waitFor(() => expect(push).toHaveBeenCalledWith("/login/user"));
	});

	it("does not call the server without the consent", () => {
		fill("Pseudo", "jane");
		fill("E-mail", "jane@example.org");
		fill("Mot de passe", "Passw0rd!");
		submit();

		expect(screen.getByRole("alert")).toHaveTextContent(
			"conditions générales d’utilisation",
		);
		expect(post).not.toHaveBeenCalled();
	});

	it("says that the email is already used and keeps the fields", async () => {
		post.mockRejectedValue(
			new AxiosError("Conflict", "ERR_BAD_REQUEST", undefined, undefined, {
				status: 409,
				data: {
					code: "validation_error",
					detail: "Invalid input.",
					errors: [{ field: "email", code: "email_taken", detail: "" }],
				},
			} as AxiosResponse),
		);

		fillAll();
		submit();

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Un compte existe déjà avec cette adresse e-mail.",
		);
		expect(screen.getByLabelText("E-mail")).toHaveValue("jane@example.org");
		expect(login).not.toHaveBeenCalled();
	});

	it("empties the form with Effacer", () => {
		fillAll();
		fireEvent.click(screen.getByRole("button", { name: "Effacer" }));

		expect(screen.getByLabelText("Pseudo")).toHaveValue("");
		expect(screen.getByRole("checkbox")).not.toBeChecked();
	});

	it("links to the terms and to the privacy policy", () => {
		expect(
			screen.getByRole("link", { name: "conditions générales d’utilisation" }),
		).toHaveAttribute("href", "/gobiloc/terms");
		expect(
			screen.getByRole("link", { name: "politique de confidentialité" }),
		).toHaveAttribute("href", "/gobiloc/privacy");
	});

	describe("the optional part", () => {
		it("is closed at first, and says that everything in it is optional", () => {
			expect(optionsToggle()).toHaveAttribute("aria-expanded", "false");
			expect(optionsToggle()).toHaveAccessibleDescription(
				/rien n’est obligatoire\. Tu pourras tout indiquer, modifier ou supprimer plus tard dans ton profil, et masquer ce que tu veux à tes colocataires\./,
			);
			expect(screen.queryByLabelText("Pronoms")).not.toBeInTheDocument();
			expect(screen.queryByLabelText("Langue")).not.toBeInTheDocument();
			// The consent is the only checkbox of the closed form.
			expect(screen.getAllByRole("checkbox")).toHaveLength(1);
		});

		it("opens and closes with its button", () => {
			fireEvent.click(optionsToggle());

			expect(optionsToggle()).toHaveAttribute("aria-expanded", "true");
			const panel = document.getElementById(
				optionsToggle().getAttribute("aria-controls") ?? "",
			);
			expect(panel).toContainElement(field("Pronoms"));
			expect(field("Langue")).toHaveValue("fr");
			expect(field("Écriture")).toHaveValue("standard");
			expect(field("Genre")).toHaveValue("");
			expect(field("Régime alimentaire")).toHaveValue("");
			expect(screen.getByLabelText("Arachides")).not.toBeChecked();

			fireEvent.click(optionsToggle());

			expect(optionsToggle()).toHaveAttribute("aria-expanded", "false");
			expect(screen.queryByLabelText("Pronoms")).not.toBeInTheDocument();
		});

		it("sends nothing more when it was opened and left as it is", async () => {
			post.mockResolvedValue({ data: {} });
			login.mockResolvedValue(null);

			fillAll();
			fireEvent.click(optionsToggle());
			submit();

			await waitFor(() => expect(login).toHaveBeenCalled());
			// Neither the language of the browser nor an empty profile.
			expect(post).toHaveBeenCalledWith("/user/", account);
			expect(document.cookie).toBe("");
		});

		it("sends what the user gave and chose with the registration", async () => {
			post.mockResolvedValue({ data: {} });
			login.mockResolvedValue(null);

			fillAll();
			fireEvent.click(optionsToggle());
			fill("Langue", "en");
			fill("Genre", " Femme ");
			fill("Pronoms", "elle");
			fill("Régime alimentaire", "vegan");
			fireEvent.click(screen.getByLabelText("Sésame"));
			fireEvent.click(
				within(
					screen.getByRole("group", { name: "Régime alimentaire" }),
				).getByLabelText("Masquer à mes colocataires"),
			);
			submit();

			await waitFor(() =>
				expect(login).toHaveBeenCalledWith("jane@example.org", "Passw0rd!"),
			);
			expect(post).toHaveBeenCalledTimes(1);
			expect(post).toHaveBeenCalledWith("/user/", {
				...account,
				language: "en",
				gender: "Femme",
				pronouns: "elle",
				diet: "vegan",
				diet_hidden: true,
				allergens: ["sesame"],
			});
			// The language applies at once in this browser too.
			expect(document.cookie).toBe("locale=en");
		});

		it("keeps what was filled when it is closed again", async () => {
			post.mockResolvedValue({ data: {} });
			login.mockResolvedValue(null);

			fillAll();
			fireEvent.click(optionsToggle());
			fill("Pronoms", "iel");
			fill("Écriture", "inclusive");
			fireEvent.click(optionsToggle());
			submit();

			await waitFor(() => expect(login).toHaveBeenCalled());
			expect(post).toHaveBeenCalledWith("/user/", {
				...account,
				pronouns: "iel",
				writing_style: "inclusive",
			});
		});

		it("creates the account without the optional fields the server refuses, and says so", async () => {
			post
				.mockRejectedValueOnce(
					apiError(400, "validation_error", ["max_length"], "pronouns"),
				)
				.mockResolvedValueOnce({ data: {} });
			login.mockResolvedValue(null);

			fillAll();
			fireEvent.click(optionsToggle());
			fill("Pronoms", "iel");
			submit();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Ton compte est créé, mais tes réglages facultatifs n’ont pas pu être enregistrés. Tu pourras les indiquer dans ton profil.",
			);
			expect(post).toHaveBeenNthCalledWith(1, "/user/", {
				...account,
				pronouns: "iel",
			});
			expect(post).toHaveBeenNthCalledWith(2, "/user/", account);
			// Not logged in behind the message: the user reads it first.
			expect(login).not.toHaveBeenCalled();

			fireEvent.click(screen.getByRole("button", { name: "Se connecter" }));

			await waitFor(() =>
				expect(login).toHaveBeenCalledWith("jane@example.org", "Passw0rd!"),
			);
		});

		it("does not retry when a required field is refused too", async () => {
			post.mockRejectedValue(
				new AxiosError("Bad", "ERR_BAD_REQUEST", undefined, undefined, {
					status: 400,
					data: {
						code: "validation_error",
						detail: "Invalid input.",
						errors: [
							{ field: "pronouns", code: "max_length", detail: "" },
							{ field: "password", code: "password_too_common", detail: "" },
						],
					},
				} as AxiosResponse),
			);

			fillAll();
			fireEvent.click(optionsToggle());
			fill("Pronoms", "iel");
			submit();

			expect(await screen.findByRole("alert")).toBeVisible();
			expect(post).toHaveBeenCalledTimes(1);
			expect(login).not.toHaveBeenCalled();
			expect(field("Pronoms")).toHaveValue("iel");
		});

		it("says when the account cannot be created without them either", async () => {
			post
				.mockRejectedValueOnce(
					apiError(400, "validation_error", ["invalid_choice"], "allergens.0"),
				)
				.mockRejectedValueOnce(apiError(429, "throttled"));

			fillAll();
			fireEvent.click(optionsToggle());
			fireEvent.click(screen.getByLabelText("Lait"));
			submit();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Trop de tentatives",
			);
			expect(post).toHaveBeenCalledTimes(2);
			expect(login).not.toHaveBeenCalled();
		});

		it("is emptied with Effacer too", async () => {
			post.mockResolvedValue({ data: {} });
			login.mockResolvedValue(null);
			fireEvent.click(optionsToggle());
			fill("Pronoms", "iel");
			fill("Langue", "en");

			fireEvent.click(screen.getByRole("button", { name: "Effacer" }));

			expect(field("Pronoms")).toHaveValue("");
			fillAll();
			submit();
			await waitFor(() => expect(login).toHaveBeenCalled());
			expect(post).toHaveBeenCalledWith("/user/", account);
		});
	});
});
