import { fetchFlatshare } from "@/api/services/flatService";
import FlatmatePage from "@/app/flatmate/[id]/page";
import { AppError } from "@/i18n/errors";
import { screen } from "@testing-library/react";
import { aFlat, aFlatmate } from "./fixtures/flat";
import { logIn } from "./helpers/auth";
import { route } from "./helpers/navigation";
import { renderWithIntl } from "./helpers/render";
import { plainSpaces } from "./helpers/spaces";

jest.mock(
	"next/navigation",
	() => jest.requireActual("./helpers/navigation").nextNavigation,
);
jest.mock(
	"@/utils/auth/useAuth",
	() => jest.requireActual("./helpers/auth").useAuthModule,
);
jest.mock("@/api/services/flatService", () => ({
	fetchFlatshare: jest.fn(),
}));

const fetchFlat = fetchFlatshare as jest.Mock;

const sam = { user_id: 7, username: "sam", flat_id: 1 };
const flat = aFlat({
	id: 1,
	users: [
		aFlatmate({ id: 7, username: "sam", avatar: undefined }),
		aFlatmate({
			id: 8,
			username: "lou",
			avatar: "avatar5",
			pronouns: "iel",
			diet: "vegan",
			allergens: ["sesame"],
			status: "do_not_disturb",
		}),
	],
});

beforeEach(() => {
	route.params = { id: "8" };
	logIn(sam);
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
		route.params = { id: "7" };
		renderWithIntl(<FlatmatePage />);

		await screen.findByRole("heading", { level: 1, name: "sam" });
		expect(
			screen.getByText("Aucune information pour le moment."),
		).toBeVisible();
	});

	it("does not find someone who is not in the flat", async () => {
		route.params = { id: "99" };
		renderWithIntl(<FlatmatePage />);

		expect(
			await screen.findByText("Ce profil n’existe pas dans ta colocation."),
		).toBeVisible();
		expect(screen.queryByRole("heading")).not.toBeInTheDocument();
	});

	it("finds nobody for a user with no flat, without calling the API", async () => {
		logIn({ ...sam, flat_id: null });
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
