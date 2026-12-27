import { renderWithIntl } from "@/__test__/helpers/render";
import { createFlatInvite } from "@/api/services/flatInviteService";
import InviteCode from "@/app/components/customsComponents/home/InviteCode";
import { fireEvent, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { AppError } from "@/i18n/errors";

jest.mock("@/api/services/flatInviteService", () => ({
	createFlatInvite: jest.fn(),
}));

const createFlatInviteMock = createFlatInvite as jest.Mock;
const invite = () =>
	fireEvent.click(screen.getByRole("button", { name: "Inviter à rejoindre" }));

describe("InviteCode", () => {
	it("creates a code and offers to copy it", async () => {
		createFlatInviteMock.mockResolvedValue({ code: "abc123" });
		const writeText = jest.fn().mockResolvedValue(undefined);
		Object.assign(navigator, { clipboard: { writeText } });
		renderWithIntl(<InviteCode />);

		invite();

		expect(await screen.findByText("abc123")).toBeInTheDocument();
		fireEvent.click(screen.getByRole("button", { name: "Copier le code" }));
		expect(writeText).toHaveBeenCalledWith("abc123");
		expect(
			await screen.findByRole("button", { name: "Copié !" }),
		).toBeInTheDocument();
	});

	it("shows an error when the code cannot be created", async () => {
		createFlatInviteMock.mockRejectedValue(new AppError("inviteFailed"));
		renderWithIntl(<InviteCode />);

		invite();

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Erreur lors de la récupération des données de l'invitation. Veuillez réessayer.",
		);
	});
});
