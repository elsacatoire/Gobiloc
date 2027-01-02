import { answerConfirm } from "@/__test__/helpers/confirm";
import {
	createDocument,
	deleteDocument,
	fetchDocuments,
	updateDocument,
} from "@/api/services/documentService";
import DocumentsPage from "@/app/documents/page";
import { AppError } from "@/i18n/errors";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { renderWithIntl } from "./helpers/render";
import { plainSpaces } from "./helpers/spaces";

jest.mock("next/navigation", () => ({
	useRouter: () => ({ push: jest.fn() }),
}));
jest.mock("@/utils/auth/useAuth", () => ({
	useAuth: () => ({
		isReady: true,
		isAuthenticated: true,
		user: { user_id: 7, username: "sam", flat_id: 1 },
	}),
}));
jest.mock("@/api/services/documentService", () => ({
	fetchDocuments: jest.fn(),
	createDocument: jest.fn(),
	updateDocument: jest.fn(),
	deleteDocument: jest.fn(),
}));

const fetchMock = fetchDocuments as jest.Mock;
const createMock = createDocument as jest.Mock;
const updateMock = updateDocument as jest.Mock;
const deleteMock = deleteDocument as jest.Mock;

const lease = {
	id: 1,
	title: "Bail",
	category: "lease",
	url: "https://drive.example.com/lease",
	note: "Signé par tout le monde",
	added_by: { id: 7, username: "sam", has_left: false },
	created_at: "2026-12-20T10:00:00Z",
	updated_at: "2026-12-20T10:00:00Z",
};
const bill = {
	...lease,
	id: 2,
	title: "Facture internet",
	category: "bill",
	url: "https://cloud.example.org/bills",
	note: "",
	added_by: null,
};

const fill = (label: string, value: string) =>
	fireEvent.change(screen.getByLabelText(label), { target: { value } });
const text = (element: HTMLElement) => plainSpaces(element.textContent ?? "");

beforeEach(() => {
	jest.clearAllMocks();
	fetchMock.mockResolvedValue([bill, lease]);
});

const renderPage = async (locale: "fr" | "en" = "fr") => {
	renderWithIntl(<DocumentsPage />, { locale });
	await screen.findByRole("heading", { level: 1 });
};

describe("DocumentsPage", () => {
	it("says that only the link is stored", async () => {
		await renderPage();

		expect(
			screen.getByText(/Gobiloc enregistre seulement le lien/),
		).toHaveTextContent("dépend des réglages de partage");
	});

	it("groups the documents by category, in the order of the categories", async () => {
		await renderPage();

		const headings = screen
			.getAllByRole("heading", { level: 2 })
			.map((heading) => heading.textContent);
		expect(headings).toEqual(["Bail et contrats", "Factures"]);
	});

	it("opens a document on its site in a new tab, and names the site", async () => {
		await renderPage();

		const link = screen.getByRole("link", { name: /Bail/ });
		expect(link).toHaveAttribute("href", "https://drive.example.com/lease");
		expect(link).toHaveAttribute("target", "_blank");
		expect(link).toHaveAttribute("rel", "noopener noreferrer");
		expect(link).toHaveAccessibleName("Bail (site externe, nouvel onglet)");

		const item = link.closest("li") as HTMLElement;
		expect(text(item)).toContain("Site externe : drive.example.com");
		expect(text(item)).toContain("Signé par tout le monde");
		expect(text(item)).toContain("Ajouté par sam");
	});

	it("names an author who left the flat, or whose account is deleted", async () => {
		const author = { ...lease.added_by, has_left: true };
		fetchMock.mockResolvedValue([bill, { ...lease, added_by: author }]);
		await renderPage();

		const item = screen
			.getByRole("link", { name: /Facture internet/ })
			.closest("li") as HTMLElement;
		expect(text(item)).toContain("Ajouté par Ex-colocataire");
		const other = screen
			.getByRole("link", { name: /Bail/ })
			.closest("li") as HTMLElement;
		expect(text(other)).toContain("Ajouté par sam (ex-colocataire)");
	});

	it("never makes a link of an address that is not https", async () => {
		fetchMock.mockResolvedValue([{ ...lease, url: "javascript:alert(1)" }]);
		await renderPage();

		expect(screen.queryByRole("link")).not.toBeInTheDocument();
		expect(screen.getByText("Bail")).toBeInTheDocument();
		expect(screen.getByText(/Ce lien ne peut pas être ouvert/)).toBeVisible();
	});

	it("has an empty state", async () => {
		fetchMock.mockResolvedValue([]);
		await renderPage("en");

		expect(screen.getByText("No documents yet.")).toBeInTheDocument();
		expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
	});

	it("shows the error when the documents cannot be loaded", async () => {
		fetchMock.mockRejectedValue(new AppError("documentsFetchFailed"));
		renderWithIntl(<DocumentsPage />);

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Impossible de charger les documents",
		);
	});

	it("adds a document from the dialog", async () => {
		const saved = {
			...lease,
			id: 3,
			title: "Attestation",
			category: "insurance",
		};
		createMock.mockResolvedValue(saved);
		await renderPage();

		fireEvent.click(
			screen.getByRole("button", { name: "Ajouter un document" }),
		);
		const dialog = await screen.findByRole("dialog");
		fill("Nom du document", " Attestation ");
		fill("Catégorie", "insurance");
		fill("Lien", " https://drive.example.com/insurance ");
		fill("Note (facultatif)", "");
		fireEvent.click(
			within(dialog).getByRole("button", { name: "Ajouter le document" }),
		);

		await waitFor(() =>
			expect(createMock).toHaveBeenCalledWith({
				title: "Attestation",
				category: "insurance",
				url: "https://drive.example.com/insurance",
				note: "",
			}),
		);
		expect(await screen.findByRole("status")).toHaveTextContent(
			"Le document est ajouté.",
		);
		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
		expect(
			screen.getByRole("heading", { level: 2, name: "Assurance" }),
		).toBeInTheDocument();
	});

	it("refuses a link that is not https before calling the API", async () => {
		await renderPage();

		fireEvent.click(
			screen.getByRole("button", { name: "Ajouter un document" }),
		);
		await screen.findByRole("dialog");
		fill("Nom du document", "Bail");
		fill("Lien", "http://drive.example.com/lease");
		fireEvent.click(
			screen.getByRole("button", { name: "Ajouter le document" }),
		);

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Saisis un lien qui commence par https://.",
		);
		expect(createMock).not.toHaveBeenCalled();
	});

	it("asks for a name", async () => {
		await renderPage();

		fireEvent.click(
			screen.getByRole("button", { name: "Ajouter un document" }),
		);
		await screen.findByRole("dialog");
		fill("Lien", "https://drive.example.com/lease");
		fireEvent.click(
			screen.getByRole("button", { name: "Ajouter le document" }),
		);

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Donne un nom au document.",
		);
		expect(createMock).not.toHaveBeenCalled();
	});

	it("keeps the dialog and the fields when the API refuses", async () => {
		createMock.mockRejectedValue(new AppError("documentAddFailed"));
		await renderPage();

		fireEvent.click(
			screen.getByRole("button", { name: "Ajouter un document" }),
		);
		await screen.findByRole("dialog");
		fill("Nom du document", "Bail");
		fill("Lien", "https://drive.example.com/lease");
		fireEvent.click(
			screen.getByRole("button", { name: "Ajouter le document" }),
		);

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Impossible d’ajouter le document",
		);
		expect(screen.getByLabelText("Nom du document")).toHaveValue("Bail");
	});

	it("edits a document with its values in the form", async () => {
		updateMock.mockResolvedValue({ ...lease, title: "Bail 2026" });
		await renderPage();

		fireEvent.click(
			screen.getByRole("button", { name: "Modifier le document Bail" }),
		);
		await screen.findByRole("dialog");
		expect(screen.getByLabelText("Lien")).toHaveValue(lease.url);
		expect(screen.getByLabelText("Catégorie")).toHaveValue("lease");
		fill("Nom du document", "Bail 2026");
		fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

		await waitFor(() =>
			expect(updateMock).toHaveBeenCalledWith(1, {
				title: "Bail 2026",
				category: "lease",
				url: lease.url,
				note: lease.note,
			}),
		);
		expect(
			await screen.findByRole("link", { name: /Bail 2026/ }),
		).toBeInTheDocument();
		expect(screen.getByRole("status")).toHaveTextContent(
			"Le document est modifié.",
		);
	});

	it("deletes a document after a confirmation", async () => {
		deleteMock.mockResolvedValue(undefined);
		await renderPage();

		fireEvent.click(
			screen.getByRole("button", { name: "Supprimer le document Bail" }),
		);
		const asked = await answerConfirm("Supprimer");

		await waitFor(() => expect(deleteMock).toHaveBeenCalledWith(1));
		expect(plainSpaces(asked)).toBe(
			"Supprimer le lien vers « Bail » ? Le fichier reste dans son espace de stockage.",
		);
		await waitFor(() =>
			expect(
				screen.queryByRole("link", { name: /^Bail/ }),
			).not.toBeInTheDocument(),
		);
		expect(screen.getByRole("status")).toHaveTextContent(
			"Le lien est supprimé.",
		);
	});

	it("deletes nothing when the confirmation is refused", async () => {
		await renderPage();

		fireEvent.click(
			screen.getByRole("button", { name: "Supprimer le document Bail" }),
		);
		await answerConfirm("Annuler");

		expect(deleteMock).not.toHaveBeenCalled();
		expect(screen.getByRole("link", { name: /^Bail/ })).toBeInTheDocument();
	});

	it("says so when the deletion fails, and keeps the document", async () => {
		deleteMock.mockRejectedValue(new AppError("documentDeleteFailed"));
		await renderPage();

		fireEvent.click(
			screen.getByRole("button", { name: "Supprimer le document Bail" }),
		);
		await answerConfirm("Supprimer");

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Impossible de supprimer le lien",
		);
		expect(screen.getByRole("link", { name: /^Bail/ })).toBeInTheDocument();
	});
});
