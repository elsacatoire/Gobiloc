import { createFlatInvite } from "@/api/services/flatInviteService";
import InviteCode from "@/app/components/customsComponents/home/InviteCode";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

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
		render(<InviteCode />);

		invite();

		expect(await screen.findByText("abc123")).toBeInTheDocument();
		fireEvent.click(screen.getByRole("button", { name: "Copier le code" }));
		expect(writeText).toHaveBeenCalledWith("abc123");
		expect(
			await screen.findByRole("button", { name: "Copié !" }),
		).toBeInTheDocument();
	});

	it("shows an error when the code cannot be created", async () => {
		createFlatInviteMock.mockRejectedValue(new Error("Invitation impossible."));
		render(<InviteCode />);

		invite();

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Invitation impossible.",
		);
	});
});
