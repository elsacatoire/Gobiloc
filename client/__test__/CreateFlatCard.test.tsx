import { renderWithIntl } from "@/__test__/helpers/render";
import { createFlat } from "@/api/services/flatService";
import CreateFlatCard from "@/app/components/customsComponents/home/CreateFlatCard";
import { AppError } from "@/i18n/errors";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { aFlat } from "./fixtures/flat";
import { authActions } from "./helpers/auth";

jest.mock("@/api/services/flatService", () => ({
	createFlat: jest.fn(),
}));
jest.mock(
	"@/utils/auth/useAuth",
	() => jest.requireActual("./helpers/auth").useAuthModule,
);

const createFlatMock = createFlat as jest.Mock;
const { refreshUserData } = authActions;

const fill = (label: string, value: string) =>
	fireEvent.change(screen.getByLabelText(label), { target: { value } });
const submit = () =>
	fireEvent.click(screen.getByRole("button", { name: "Créer la colocation" }));

describe("CreateFlatCard", () => {
	it("creates the flat, then refreshes the user", async () => {
		createFlatMock.mockResolvedValue(aFlat({ id: 7, name: "Rue Malbec" }));
		renderWithIntl(<CreateFlatCard />);

		fill("Nom de la colocation", "  Rue Malbec ");
		fill("Description (facultatif)", "Trois chambres");
		submit();

		await waitFor(() => expect(refreshUserData).toHaveBeenCalledTimes(1));
		expect(createFlatMock).toHaveBeenCalledWith({
			name: "Rue Malbec",
			description: "Trois chambres",
			currency: "EUR",
		});
	});

	it("sends no description as null", async () => {
		createFlatMock.mockResolvedValue(aFlat({ id: 7, name: "Rue Malbec" }));
		renderWithIntl(<CreateFlatCard />);

		fill("Nom de la colocation", "Rue Malbec");
		submit();

		await waitFor(() => expect(refreshUserData).toHaveBeenCalledTimes(1));
		expect(createFlatMock).toHaveBeenCalledWith({
			name: "Rue Malbec",
			description: null,
			currency: "EUR",
		});
	});

	it("lets the user choose the currency of the budget", async () => {
		createFlatMock.mockResolvedValue(aFlat({ id: 7, name: "Rue Malbec" }));
		renderWithIntl(<CreateFlatCard />);

		const select = screen.getByLabelText("Devise du budget");
		expect(select).toHaveValue("EUR");
		expect(
			screen.getByRole("option", { name: "CHF – franc suisse" }),
		).toBeInTheDocument();
		expect(screen.getAllByRole("option")).toHaveLength(12);

		fill("Nom de la colocation", "Rue Malbec");
		fill("Devise du budget", "CHF");
		submit();

		await waitFor(() =>
			expect(createFlatMock).toHaveBeenCalledWith({
				name: "Rue Malbec",
				description: null,
				currency: "CHF",
			}),
		);
	});

	it("says, before the flat is created, until when the currency can be changed", () => {
		renderWithIntl(<CreateFlatCard />);

		const warning = screen.getByText(
			"Tu pourras changer la devise tant que le budget n’a aucune dépense. Après la première dépense, elle ne pourra plus être modifiée.",
		);
		expect(warning).toBeVisible();
		expect(
			screen.getByLabelText("Devise du budget"),
		).toHaveAccessibleDescription(warning.textContent ?? "");
		expect(createFlatMock).not.toHaveBeenCalled();
	});

	it("asks for a name and sends nothing without one", () => {
		renderWithIntl(<CreateFlatCard />);

		fill("Nom de la colocation", "   ");
		submit();

		expect(screen.getByRole("alert")).toHaveTextContent(
			"Donne un nom à ta colocation.",
		);
		expect(createFlatMock).not.toHaveBeenCalled();
	});

	it("shows the error and does not refresh when the creation fails", async () => {
		createFlatMock.mockRejectedValue(new AppError("flatCreateFailed"));
		renderWithIntl(<CreateFlatCard />);

		fill("Nom de la colocation", "Rue Malbec");
		submit();

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Impossible de créer la colocation. Réessaie.",
		);
		expect(refreshUserData).not.toHaveBeenCalled();
	});
});
