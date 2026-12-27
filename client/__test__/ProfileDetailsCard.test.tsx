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
	gender_hidden: false,
	pronouns: null,
	pronouns_hidden: false,
	diet: null,
	diet_hidden: false,
	status: null,
	away_until: null,
};

const filled: UserType = {
	...empty,
	gender: "femme",
	pronouns: "elle",
	pronouns_hidden: true,
	diet: "vegetarian",
	status: "away",
	away_until: "2027-01-03",
};

// The input or the select of a label; its group has the same name.
const field = (name: string) =>
	screen.getByLabelText(name, { selector: "input, select" });
const group = (name: string) => screen.getByRole("group", { name });

beforeEach(() => {
	// The API answers the profile with the changes it was sent.
	save.mockImplementation(async (_id, changes) => ({ ...filled, ...changes }));
});

describe("ProfileDetailsCard", () => {
	it("says that everything is optional and who sees it", () => {
		renderWithIntl(<ProfileDetailsCard userId={4} profile={empty} />);

		expect(
			screen.getByText(
				"Tout est facultatif. Tes colocataires voient ce que tu indiques ici, sauf ce que tu masques.",
			),
		).toBeVisible();
	});

	it("preselects nothing in an empty profile", () => {
		renderWithIntl(<ProfileDetailsCard userId={4} profile={empty} />);

		expect(field("Genre")).toHaveValue("");
		expect(field("Pronoms")).toHaveValue("");
		expect(field("Régime alimentaire")).toHaveValue("");
		expect(field("Statut")).toHaveValue("");
		for (const box of screen.getAllByRole("checkbox")) {
			expect(box).not.toBeChecked();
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
		fireEvent.click(
			within(group("Genre")).getByLabelText("Masquer à mes colocataires"),
		);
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
			gender_hidden: true,
			pronouns: null,
			pronouns_hidden: false,
			diet: "vegan",
			diet_hidden: false,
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
