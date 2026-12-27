import { fetchFlatshare } from "@/api/services/flatService";
import FlatmatePage from "@/app/flatmate/[id]/page";
import { AppError } from "@/i18n/errors";
import { useAuth } from "@/utils/auth/useAuth";
import { screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { renderWithIntl } from "./helpers/render";
import { plainSpaces } from "./helpers/spaces";

let routeId = "8";
jest.mock("next/navigation", () => ({
	useRouter: () => ({ push: jest.fn() }),
	useParams: () => ({ id: routeId }),
}));
jest.mock("@/utils/auth/useAuth", () => ({
	useAuth: jest.fn(),
}));
jest.mock("@/api/services/flatService", () => ({
	fetchFlatshare: jest.fn(),
}));

const fetchFlat = fetchFlatshare as jest.Mock;
const useAuthMock = useAuth as jest.Mock;

const flat = {
	id: 1,
	name: "Flat",
	description: "",
	users: [
		{ id: 7, username: "sam" },
		{
			id: 8,
			username: "lou",
			avatar: "avatar5",
			pronouns: "iel",
			diet: "vegan",
			allergens: ["sesame"],
			status: "do_not_disturb",
		},
	],
};

beforeEach(() => {
	routeId = "8";
	useAuthMock.mockReturnValue({
		isReady: true,
		isAuthenticated: true,
		user: { user_id: 7, username: "sam", flat_id: 1 },
	});
	fetchFlat.mockResolvedValue(flat);
});

describe("FlatmatePage", () => {
	it("shows what the flatmate shares, read only", async () => {
		renderWithIntl(<FlatmatePage />);

		expect(
			await screen.findByRole("heading", { level: 1, name: "lou" }),
		).toBeVisible();
		expect(screen.getByText("Ne pas déranger")).toBeVisible();
		expect(
			screen.getByText((text) => plainSpaces(text) === "Pronoms : iel"),
		).toBeVisible();
		expect(screen.getByText("Régime végane")).toBeVisible();
		expect(
			screen.getByRole("list", { name: "Allergies alimentaires" }),
		).toHaveTextContent("Sésame");
		expect(
			decodeURIComponent(
				screen.getByAltText("Avatar de lou").getAttribute("src") ?? "",
			),
		).toContain("/images/avatar5.jpg");
		expect(screen.queryByText(/Genre/)).not.toBeInTheDocument();
		expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
		expect(screen.queryByRole("button")).not.toBeInTheDocument();
		expect(
			screen.getByRole("link", { name: "Retour à la page d’accueil" }),
		).toHaveAttribute("href", "/");
	});

	it("says when a flatmate shares nothing", async () => {
		routeId = "7";
		renderWithIntl(<FlatmatePage />);

		await screen.findByRole("heading", { level: 1, name: "sam" });
		expect(
			screen.getByText("Aucune information pour le moment."),
		).toBeVisible();
	});

	it("does not find someone who is not in the flat", async () => {
		routeId = "99";
		renderWithIntl(<FlatmatePage />);

		expect(
			await screen.findByText("Ce profil n’existe pas dans ta colocation."),
		).toBeVisible();
		expect(screen.queryByRole("heading")).not.toBeInTheDocument();
	});

	it("finds nobody for a user with no flat, without calling the API", async () => {
		useAuthMock.mockReturnValue({
			isReady: true,
			isAuthenticated: true,
			user: { user_id: 7, username: "sam", flat_id: null },
		});
		renderWithIntl(<FlatmatePage />);

		expect(
			await screen.findByText("Ce profil n’existe pas dans ta colocation."),
		).toBeVisible();
		expect(fetchFlat).not.toHaveBeenCalled();
	});

	it("says when the flat cannot be read", async () => {
		fetchFlat.mockRejectedValue(new AppError("flatFetchFailed"));
		renderWithIntl(<FlatmatePage />);

		expect(await screen.findByRole("alert")).toBeVisible();
		expect(
			screen.queryByText("Ce profil n’existe pas dans ta colocation."),
		).not.toBeInTheDocument();
	});
});
