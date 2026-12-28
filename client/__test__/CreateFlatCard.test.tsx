import { renderWithIntl } from "@/__test__/helpers/render";
import { createFlatInvite } from "@/api/services/flatInviteService";
import { createFlat } from "@/api/services/flatService";
import CreateFlatCard from "@/app/components/customsComponents/home/CreateFlatCard";
import { AppError } from "@/i18n/errors";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { aFlat } from "./fixtures/flat";
import { authActions } from "./helpers/auth";

jest.mock("@/api/services/flatService", () => ({
	createFlat: jest.fn(),
}));
jest.mock("@/api/services/flatInviteService", () => ({
	createFlatInvite: jest.fn(),
}));
jest.mock(
	"@/utils/auth/useAuth",
	() => jest.requireActual("./helpers/auth").useAuthModule,
);

const createFlatMock = createFlat as jest.Mock;
const createFlatInviteMock = createFlatInvite as jest.Mock;
const { refreshUserData } = authActions;
const onCreated = jest.fn();

beforeEach(() => jest.clearAllMocks());

const fill = (label: string, value: string) =>
	fireEvent.change(screen.getByLabelText(label), { target: { value } });
const submit = () =>
	fireEvent.click(screen.getByRole("button", { name: "Créer la colocation" }));
const addPerson = () =>
	fireEvent.click(screen.getByRole("button", { name: "Ajouter une personne" }));
const person = (number: number) =>
	screen.getByLabelText(`Prénom ou pseudo de la personne ${number}`);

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

	describe("flatmates to invite", () => {
		beforeEach(() => {
			createFlatMock.mockResolvedValue({ id: 7, name: "Rue Malbec" });
		});

		it("starts with one line, adds and removes lines", () => {
			renderWithIntl(<CreateFlatCard />);

			expect(screen.getAllByPlaceholderText("Prénom ou pseudo")).toHaveLength(
				1,
			);
			addPerson();
			addPerson();
			fireEvent.change(person(1), { target: { value: "Léa" } });
			fireEvent.change(person(2), { target: { value: "Sam" } });
			fireEvent.change(person(3), { target: { value: "Noor" } });

			fireEvent.click(
				screen.getByRole("button", { name: "Supprimer la ligne 2" }),
			);

			expect(screen.getAllByPlaceholderText("Prénom ou pseudo")).toHaveLength(
				2,
			);
			expect(person(1)).toHaveValue("Léa");
			expect(person(2)).toHaveValue("Noor");
		});

		it("offers ten lines at most", () => {
			renderWithIntl(<CreateFlatCard />);

			for (let line = 1; line < 10; line++) {
				addPerson();
			}

			expect(screen.getAllByPlaceholderText("Prénom ou pseudo")).toHaveLength(
				10,
			);
			expect(
				screen.queryByRole("button", { name: "Ajouter une personne" }),
			).not.toBeInTheDocument();
		});

		it("creates the flat, then one invitation per person named", async () => {
			createFlatInviteMock
				.mockResolvedValueOnce({ code: "code-for-lea" })
				.mockResolvedValueOnce({ code: "code-for-sam" });
			renderWithIntl(<CreateFlatCard onCreated={onCreated} />);

			fill("Nom de la colocation", "Rue Malbec");
			addPerson();
			addPerson();
			fireEvent.change(person(1), { target: { value: " Léa " } });
			fireEvent.change(person(2), { target: { value: "   " } });
			fireEvent.change(person(3), { target: { value: "Sam" } });
			submit();

			await waitFor(() => expect(refreshUserData).toHaveBeenCalledTimes(1));
			// With the id of the new flat: the session does not know it yet.
			expect(createFlatInviteMock.mock.calls).toEqual([[7], [7]]);
			expect(onCreated).toHaveBeenCalledWith({
				flatName: "Rue Malbec",
				invitations: [
					{ name: "Léa", code: "code-for-lea" },
					{ name: "Sam", code: "code-for-sam" },
				],
			});
			// The result is handed over before the form goes away.
			expect(onCreated.mock.invocationCallOrder[0]).toBeLessThan(
				refreshUserData.mock.invocationCallOrder[0],
			);
		});

		it("creates no invitation when nobody is named", async () => {
			renderWithIntl(<CreateFlatCard onCreated={onCreated} />);

			fill("Nom de la colocation", "Rue Malbec");
			submit();

			await waitFor(() => expect(refreshUserData).toHaveBeenCalledTimes(1));
			expect(createFlatInviteMock).not.toHaveBeenCalled();
			expect(onCreated).toHaveBeenCalledWith({
				flatName: "Rue Malbec",
				invitations: [],
			});
		});

		it("keeps the flat and says which invitation failed", async () => {
			createFlatInviteMock
				.mockRejectedValueOnce(new AppError("inviteFailed"))
				.mockResolvedValueOnce({ code: "code-for-sam" });
			renderWithIntl(<CreateFlatCard onCreated={onCreated} />);

			fill("Nom de la colocation", "Rue Malbec");
			addPerson();
			fireEvent.change(person(1), { target: { value: "Léa" } });
			fireEvent.change(person(2), { target: { value: "Sam" } });
			submit();

			await waitFor(() => expect(refreshUserData).toHaveBeenCalledTimes(1));
			expect(onCreated).toHaveBeenCalledWith({
				flatName: "Rue Malbec",
				invitations: [
					{ name: "Léa", code: null },
					{ name: "Sam", code: "code-for-sam" },
				],
			});
			expect(screen.queryByRole("alert")).not.toBeInTheDocument();
		});

		it("creates no invitation when the flat is refused", async () => {
			createFlatMock.mockRejectedValue(new AppError("alreadyInFlat"));
			renderWithIntl(<CreateFlatCard onCreated={onCreated} />);

			fill("Nom de la colocation", "Rue Malbec");
			fireEvent.change(person(1), { target: { value: "Léa" } });
			submit();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Tu fais déjà partie d’une colocation.",
			);
			expect(createFlatInviteMock).not.toHaveBeenCalled();
			expect(onCreated).not.toHaveBeenCalled();
			expect(person(1)).toHaveValue("Léa");
		});

		it("names the group of lines and explains it", () => {
			renderWithIntl(<CreateFlatCard />, { locale: "en" });

			expect(
				screen.getByRole("group", { name: "Your flatmates (optional)" }),
			).toHaveAccessibleDescription(/One line per person to invite/);
		});
	});
});
