import { saveProfileDetails } from "@/api/services/userService";
import ProfileDetailsCard from "@/app/profile/components/ProfileDetailsCard";
import { AppError } from "@/i18n/errors";
import type { UserType } from "@/types/UserType";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { renderWithIntl } from "./helpers/render";
import "./helpers/resizeObserver";

jest.mock("@/api/services/userService", () => ({
	saveProfileDetails: jest.fn(),
}));

const save = saveProfileDetails as jest.Mock;

const account: UserType = {
	user_id: 4,
	username: "jane",
	email: "jane@test.com",
	date_joined: "2026-01-01T00:00:00Z",
	flat_share_id: 1,
};

const empty: UserType = {
	...account,
	gender: null,
	gender_hidden: true,
	pronouns: null,
	pronouns_hidden: false,
	diet: null,
	diet_hidden: false,
	allergens: [],
	allergens_hidden: false,
	status: null,
	away_until: null,
};

const filled: UserType = {
	...empty,
	gender: "femme",
	gender_hidden: false,
	pronouns: "elle",
	pronouns_hidden: true,
	diet: "vegetarian",
	allergens: ["peanuts", "milk"],
	status: "away",
	away_until: "2027-01-03",
};

// The input or the select of a label; its group has the same name.
const field = (name: string) =>
	screen.getByLabelText(name, { selector: "input, select" });
const group = (name: string) => screen.getByRole("group", { name });
const hide = (name: string) =>
	within(group(name)).getByLabelText("Masquer à mes colocataires");
const visibleNote = "Tes colocataires voient ce que tu indiques ici.";
const hiddenNote =
	"Tes colocataires ne voient pas ce que tu indiques ici, ni que tu l’as indiqué.";

beforeEach(() => {
	// The API answers the profile with the changes it was sent.
	save.mockImplementation(async (_id, changes) => ({ ...filled, ...changes }));
});

describe("ProfileDetailsCard", () => {
	it("says that everything is optional and who sees it", () => {
		renderWithIntl(<ProfileDetailsCard userId={4} profile={empty} />);

		expect(
			screen.getByText(
				"Tout est facultatif, et tu peux tout modifier ou supprimer quand tu veux. Pour chaque information, tu choisis si tes colocataires la voient. Ton genre est masqué tant que tu ne choisis pas de l’afficher.",
			),
		).toBeVisible();
	});

	it("hides the gender by default, and nothing else", () => {
		// An account from before the flags: the defaults of the API.
		renderWithIntl(<ProfileDetailsCard userId={4} profile={account} />);

		expect(hide("Genre")).toBeChecked();
		expect(hide("Pronoms")).not.toBeChecked();
		expect(hide("Régime alimentaire")).not.toBeChecked();
		expect(hide("Allergies alimentaires")).not.toBeChecked();
	});

	it("says under each item what the flatmates see", () => {
		renderWithIntl(<ProfileDetailsCard userId={4} profile={empty} />);

		expect(hide("Genre")).toHaveAccessibleDescription(hiddenNote);
		expect(hide("Pronoms")).toHaveAccessibleDescription(visibleNote);

		fireEvent.click(hide("Genre"));
		fireEvent.click(hide("Pronoms"));

		expect(hide("Genre")).toHaveAccessibleDescription(visibleNote);
		expect(hide("Pronoms")).toHaveAccessibleDescription(hiddenNote);
		expect(within(group("Genre")).getByText(visibleNote)).toBeVisible();
	});

	it("suggests genders and pronouns, and takes any other text", () => {
		const { container } = renderWithIntl(
			<ProfileDetailsCard userId={4} profile={empty} />,
		);
		const suggestions = (name: string) =>
			[
				...(container.querySelectorAll(
					`datalist#${CSS.escape(field(name).getAttribute("list") ?? "")} option`,
				) as NodeListOf<HTMLOptionElement>),
			].map((option) => option.value);

		expect(suggestions("Genre")).toEqual([
			"Femme",
			"Homme",
			"Non-binaire",
			"Genre fluide",
			"Agenre",
		]);
		expect(suggestions("Pronoms")).toEqual([
			"elle",
			"il",
			"iel",
			"elle/iel",
			"il/iel",
		]);
		expect(field("Genre")).toHaveAccessibleDescription(
			"Pour le genre et les pronoms, choisis une suggestion ou écris tes propres mots.",
		);
	});

	it("suggests genders and pronouns in English", () => {
		const { container } = renderWithIntl(
			<ProfileDetailsCard userId={4} profile={empty} />,
			{ locale: "en" },
		);
		const values = [
			...(container.querySelectorAll(
				"datalist option",
			) as NodeListOf<HTMLOptionElement>),
		].map((option) => option.value);

		expect(values).toEqual([
			"Woman",
			"Man",
			"Non-binary",
			"Genderfluid",
			"Agender",
			"she/her",
			"he/him",
			"they/them",
			"she/they",
			"he/they",
		]);
	});

	it("offers the 14 allergens as checkboxes", () => {
		renderWithIntl(<ProfileDetailsCard userId={4} profile={filled} />);
		const boxes = within(group("Allergies alimentaires")).getAllByRole(
			"checkbox",
		);

		// 14 allergens and the "hide" checkbox.
		expect(boxes).toHaveLength(15);
		expect(screen.getByLabelText("Arachides")).toBeChecked();
		expect(screen.getByLabelText("Lait")).toBeChecked();
		expect(screen.getByLabelText("Œufs")).not.toBeChecked();
	});

	it("saves the allergens the user ticks, in the order of the list", async () => {
		renderWithIntl(<ProfileDetailsCard userId={4} profile={filled} />);

		fireEvent.click(screen.getByLabelText("Lait"));
		fireEvent.click(screen.getByLabelText("Sésame"));
		fireEvent.click(screen.getByLabelText("Œufs"));
		fireEvent.click(hide("Allergies alimentaires"));
		fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

		await screen.findByText("Profil enregistré.");
		expect(save).toHaveBeenCalledWith(
			4,
			expect.objectContaining({
				allergens: ["eggs", "peanuts", "sesame"],
				allergens_hidden: true,
			}),
		);
	});

	it("deletes the allergens at once", async () => {
		renderWithIntl(<ProfileDetailsCard userId={4} profile={filled} />);

		fireEvent.click(
			within(group("Allergies alimentaires")).getByRole("button", {
				name: "Supprimer cette information",
			}),
		);

		await screen.findByText("Information supprimée.");
		expect(save).toHaveBeenCalledWith(4, { allergens: [] });
		expect(screen.getByLabelText("Arachides")).not.toBeChecked();
	});

	it("says that an absence ends by itself after the return date", () => {
		renderWithIntl(<ProfileDetailsCard userId={4} profile={filled} />);

		expect(field("Date de retour (facultatif)")).toHaveAccessibleDescription(
			"Avec une date de retour, ton absence s’efface toute seule le lendemain de cette date.",
		);
	});

	it("preselects nothing in an empty profile", () => {
		renderWithIntl(<ProfileDetailsCard userId={4} profile={empty} />);

		expect(field("Genre")).toHaveValue("");
		expect(field("Pronoms")).toHaveValue("");
		expect(field("Régime alimentaire")).toHaveValue("");
		expect(field("Statut")).toHaveValue("");
		// Only "hide my gender" is ticked: the default of the API.
		for (const box of screen.getAllByRole("checkbox")) {
			if (box === hide("Genre")) {
				expect(box).toBeChecked();
			} else {
				expect(box).not.toBeChecked();
			}
		}
		expect(
			screen.queryByRole("button", { name: "Supprimer cette information" }),
		).not.toBeInTheDocument();
		expect(screen.queryByLabelText(/Date de retour/)).not.toBeInTheDocument();
	});

	it("shows what the account holds", () => {
		renderWithIntl(<ProfileDetailsCard userId={4} profile={filled} />);

		expect(field("Genre")).toHaveValue("femme");
		expect(field("Pronoms")).toHaveValue("elle");
		expect(field("Régime alimentaire")).toHaveValue("vegetarian");
		expect(field("Statut")).toHaveValue("away");
		expect(field("Date de retour (facultatif)")).toHaveValue("2027-01-03");
		expect(
			within(group("Pronoms")).getByLabelText("Masquer à mes colocataires"),
		).toBeChecked();
		expect(
			within(group("Genre")).getByLabelText("Masquer à mes colocataires"),
		).not.toBeChecked();
	});

	it("saves what the user fills, hides and chooses", async () => {
		const onSaved = jest.fn();
		renderWithIntl(
			<ProfileDetailsCard userId={4} profile={empty} onSaved={onSaved} />,
		);

		fireEvent.change(field("Genre"), {
			target: { value: "  non-binaire " },
		});
		// Shows the gender, hides the diet.
		fireEvent.click(hide("Genre"));
		fireEvent.click(hide("Régime alimentaire"));
		fireEvent.change(field("Régime alimentaire"), {
			target: { value: "vegan" },
		});
		fireEvent.change(field("Statut"), {
			target: { value: "away" },
		});
		fireEvent.change(field("Date de retour (facultatif)"), {
			target: { value: "2027-02-01" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

		expect(await screen.findByText("Profil enregistré.")).toBeVisible();
		expect(save).toHaveBeenCalledWith(4, {
			gender: "non-binaire",
			gender_hidden: false,
			pronouns: null,
			pronouns_hidden: false,
			diet: "vegan",
			diet_hidden: true,
			allergens: [],
			allergens_hidden: false,
			status: "away",
			away_until: "2027-02-01",
		});
		expect(onSaved).toHaveBeenCalledWith(
			expect.objectContaining({ gender: "non-binaire" }),
		);
	});

	it("deletes an emptied text and a cleared status", async () => {
		renderWithIntl(<ProfileDetailsCard userId={4} profile={filled} />);

		fireEvent.change(field("Genre"), {
			target: { value: "" },
		});
		fireEvent.change(field("Statut"), {
			target: { value: "" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

		await screen.findByText("Profil enregistré.");
		expect(save).toHaveBeenCalledWith(
			4,
			expect.objectContaining({
				gender: null,
				status: null,
				away_until: null,
			}),
		);
	});

	it("deletes one item at once, and leaves the rest of the form", async () => {
		renderWithIntl(<ProfileDetailsCard userId={4} profile={filled} />);
		fireEvent.change(field("Pronoms"), {
			target: { value: "iel" },
		});

		fireEvent.click(
			within(group("Genre")).getByRole("button", {
				name: "Supprimer cette information",
			}),
		);

		expect(await screen.findByText("Information supprimée.")).toBeVisible();
		expect(save).toHaveBeenCalledWith(4, { gender: null });
		expect(field("Genre")).toHaveValue("");
		expect(field("Pronoms")).toHaveValue("iel");
		expect(
			within(group("Genre")).queryByRole("button", {
				name: "Supprimer cette information",
			}),
		).not.toBeInTheDocument();
	});

	it("offers to delete the diet too", async () => {
		renderWithIntl(<ProfileDetailsCard userId={4} profile={filled} />);

		fireEvent.click(
			within(group("Régime alimentaire")).getByRole("button", {
				name: "Supprimer cette information",
			}),
		);

		await screen.findByText("Information supprimée.");
		expect(save).toHaveBeenCalledWith(4, { diet: null });
		expect(field("Régime alimentaire")).toHaveValue("");
	});

	it("says when the profile cannot be saved, and keeps the form", async () => {
		save.mockRejectedValueOnce(new AppError("profileSaveFailed"));
		renderWithIntl(<ProfileDetailsCard userId={4} profile={filled} />);
		fireEvent.change(field("Genre"), {
			target: { value: "autre" },
		});

		fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

		expect(await screen.findByRole("alert")).toBeVisible();
		expect(field("Genre")).toHaveValue("autre");
		expect(screen.queryByText("Profil enregistré.")).not.toBeInTheDocument();
		await waitFor(() =>
			expect(screen.getByRole("button", { name: "Enregistrer" })).toBeEnabled(),
		);
	});

	it("is in English too", () => {
		renderWithIntl(<ProfileDetailsCard userId={4} profile={filled} />, {
			locale: "en",
		});

		expect(field("Gender")).toHaveValue("femme");
		expect(
			screen.getByRole("option", { name: "Do not disturb" }),
		).toBeVisible();
		expect(
			within(group("Diet")).getByLabelText("Hide from my flatmates"),
		).toBeVisible();
	});
});
