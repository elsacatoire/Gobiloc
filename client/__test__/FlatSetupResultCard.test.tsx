import { renderWithIntl } from "@/__test__/helpers/render";
import { createFlatInvite } from "@/api/services/flatInviteService";
import FlatSetupResultCard from "@/app/components/customsComponents/home/FlatSetupResultCard";
import { AppError } from "@/i18n/errors";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { plainSpaces } from "./helpers/spaces";

jest.mock("@/api/services/flatInviteService", () => ({
	createFlatInvite: jest.fn(),
}));

const createFlatInviteMock = createFlatInvite as jest.Mock;
const onClose = jest.fn();
const origin = window.location.origin;

const show = (
	invitations: { name: string; code: string | null }[],
	locale: "fr" | "en" = "fr",
) =>
	renderWithIntl(
		<FlatSetupResultCard
			result={{ flatName: "Rue Malbec", invitations }}
			onClose={onClose}
		/>,
		{ locale },
	);

beforeEach(() => jest.clearAllMocks());

describe("FlatSetupResultCard", () => {
	it("says the flat is created and takes the focus", () => {
		show([]);

		const title = screen.getByRole("heading", { level: 2 });
		expect(plainSpaces(title.textContent ?? "")).toBe(
			"La colocation « Rue Malbec » est créée",
		);
		expect(title).toHaveFocus();
		expect(
			screen.getByText(/Pour inviter tes colocataires/),
		).toBeInTheDocument();
		expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
	});

	it("gives each person an invitation link and its code", () => {
		show([
			{ name: "Léa", code: "code-for-lea-1234" },
			{ name: "Sam", code: "code-for-sam-5678" },
		]);

		expect(screen.getByLabelText("Lien d’invitation pour Léa")).toHaveValue(
			`${origin}/join#code-for-lea-1234`,
		);
		expect(screen.getByLabelText("Lien d’invitation pour Sam")).toHaveValue(
			`${origin}/join#code-for-sam-5678`,
		);
		expect(screen.getByText("code-for-lea-1234")).toBeInTheDocument();
		expect(screen.getByText(/valable 7 jours/)).toBeInTheDocument();
		expect(screen.getByText(/ils ne seront plus affichés/)).toBeInTheDocument();
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
	});

	it("copies the link of one person", async () => {
		const writeText = jest.fn().mockResolvedValue(undefined);
		Object.assign(navigator, { clipboard: { writeText } });
		show([
			{ name: "Léa", code: "code-for-lea-1234" },
			{ name: "Sam", code: "code-for-sam-5678" },
		]);

		fireEvent.click(
			screen.getByRole("button", {
				name: "Copier le lien d’invitation pour Sam",
			}),
		);

		expect(
			await screen.findByRole("button", { name: "Copié\u00a0!" }),
		).toBeInTheDocument();
		expect(writeText).toHaveBeenCalledWith(`${origin}/join#code-for-sam-5678`);
	});

	it("says how to copy by hand when the clipboard is refused", async () => {
		const writeText = jest.fn().mockRejectedValue(new Error("denied"));
		Object.assign(navigator, { clipboard: { writeText } });
		show([{ name: "Léa", code: "code-for-lea-1234" }]);

		fireEvent.click(
			screen.getByRole("button", {
				name: "Copier le lien d’invitation pour Léa",
			}),
		);

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"sélectionne le lien pour le copier",
		);
	});

	it("names the invitation that failed, and how many did", () => {
		show([
			{ name: "Léa", code: null },
			{ name: "Sam", code: "code-for-sam-5678" },
		]);

		expect(screen.getByRole("alert")).toHaveTextContent(
			"La colocation est créée, mais 1 invitation n’a pas pu l’être.",
		);
		expect(
			screen.getByText("L’invitation pour Léa n’a pas pu être créée."),
		).toBeInTheDocument();
		expect(
			screen.queryByLabelText("Lien d’invitation pour Léa"),
		).not.toBeInTheDocument();
		expect(screen.getByLabelText("Lien d’invitation pour Sam")).toBeVisible();
	});

	it("counts several failures in each language", () => {
		show(
			[
				{ name: "Léa", code: null },
				{ name: "Sam", code: null },
			],
			"en",
		);

		expect(screen.getByRole("alert")).toHaveTextContent(
			"The flat share has been created, but 2 invitations could not be.",
		);
	});

	it("creates a failed invitation again on request", async () => {
		createFlatInviteMock.mockResolvedValue({ code: "second-try-code" });
		show([{ name: "Léa", code: null }]);

		fireEvent.click(
			screen.getByRole("button", {
				name: "Créer de nouveau l’invitation pour Léa",
			}),
		);

		expect(
			await screen.findByLabelText("Lien d’invitation pour Léa"),
		).toHaveValue(`${origin}/join#second-try-code`);
		// For the flat of the session, known by now.
		expect(createFlatInviteMock).toHaveBeenCalledWith();
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
	});

	it("keeps the message when the new try fails too", async () => {
		createFlatInviteMock.mockRejectedValue(new AppError("inviteFailed"));
		show([{ name: "Léa", code: null }]);

		const retry = screen.getByRole("button", {
			name: "Créer de nouveau l’invitation pour Léa",
		});
		fireEvent.click(retry);

		await waitFor(() => expect(retry).toBeEnabled());
		expect(createFlatInviteMock).toHaveBeenCalledTimes(1);
		expect(
			screen.getByText("L’invitation pour Léa n’a pas pu être créée."),
		).toBeInTheDocument();
	});

	it("closes on request", () => {
		show([]);

		fireEvent.click(screen.getByRole("button", { name: "Fermer" }));

		expect(onClose).toHaveBeenCalledTimes(1);
	});
});
