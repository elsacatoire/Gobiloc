import { flatshareQuery } from "@/api/queries";
import { createQueryClient } from "@/api/queryClient";
import { acceptFlatInvite } from "@/api/services/flatInviteService";
import JoinFlatCard from "@/app/components/customsComponents/home/JoinFlatCard";
import JoinPage from "@/app/join/page";
import { useAuth } from "@/utils/auth/useAuth";
import { readPendingInvite, savePendingInvite } from "@/utils/invitation";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithIntl } from "./helpers/render";

const replace = jest.fn();
jest.mock("next/navigation", () => ({
	useRouter: () => ({ replace, push: jest.fn() }),
}));
jest.mock("@/utils/auth/useAuth", () => ({
	useAuth: jest.fn(),
}));
jest.mock("@/api/services/flatInviteService", () => ({
	acceptFlatInvite: jest.fn(),
}));

const useAuthMock = useAuth as jest.Mock;
const CODE = "kJ3v9QxT_b7LmZp2Ra-W";
const updateUser = jest.fn();

const session = (user: { flat_id: number | null } | null) =>
	useAuthMock.mockReturnValue({
		isReady: true,
		isAuthenticated: user !== null,
		user,
		updateUser,
	});

beforeEach(() => {
	jest.clearAllMocks();
	sessionStorage.clear();
	window.history.replaceState(null, "", `/join#${CODE}`);
});

afterAll(() => window.history.replaceState(null, "", "/"));

describe("JoinPage", () => {
	it("keeps the code for the tab and takes it out of the address", async () => {
		session(null);
		renderWithIntl(<JoinPage />);

		await screen.findByRole("heading", { level: 1 });
		expect(readPendingInvite()).toBe(CODE);
		expect(window.location.hash).toBe("");
		expect(window.location.pathname).toBe("/join");
	});

	it("sends a visitor to the account pages, and joins nothing", async () => {
		session(null);
		renderWithIntl(<JoinPage />);

		expect(
			await screen.findByText(/Tu as reçu une invitation/),
		).toBeInTheDocument();
		expect(
			screen.getByRole("link", { name: "Créer un compte" }),
		).toHaveAttribute("href", "/register");
		expect(screen.getByRole("link", { name: "Se connecter" })).toHaveAttribute(
			"href",
			"/login/user",
		);
		expect(replace).not.toHaveBeenCalled();
		expect(acceptFlatInvite).not.toHaveBeenCalled();
	});

	it("sends a logged-in user without a flat to the home page to accept", async () => {
		session({ flat_id: null });
		renderWithIntl(<JoinPage />);

		await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
		expect(readPendingInvite()).toBe(CODE);
		expect(acceptFlatInvite).not.toHaveBeenCalled();
	});

	it("tells a user who has a flat to leave it first", async () => {
		session({ flat_id: 3 });
		renderWithIntl(<JoinPage />, { locale: "en" });

		expect(
			await screen.findByText(/You’re already in a flat share/),
		).toBeInTheDocument();
		expect(replace).not.toHaveBeenCalled();
	});

	it("says so when the link holds no code", async () => {
		window.history.replaceState(null, "", "/join#nope");
		session({ flat_id: null });
		renderWithIntl(<JoinPage />);

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Ce lien d’invitation est incomplet.",
		);
		expect(readPendingInvite()).toBeNull();
		expect(replace).not.toHaveBeenCalled();
	});

	it("uses the code kept earlier when the page is opened again", async () => {
		savePendingInvite(CODE);
		window.history.replaceState(null, "", "/join");
		session({ flat_id: null });
		renderWithIntl(<JoinPage />);

		await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
	});
});

describe("JoinFlatCard with the code of a link", () => {
	it("says the code is filled in, joins on request and forgets the code", async () => {
		const flat = { id: 12, name: "Les Lilas", description: null, users: [] };
		const queryClient = createQueryClient();
		session({ flat_id: null });
		savePendingInvite(CODE);
		(acceptFlatInvite as jest.Mock).mockResolvedValue(flat);
		renderWithIntl(
			<JoinFlatCard inviteCode={CODE} setInviteCode={jest.fn()} fromLink />,
			{ queryClient },
		);

		expect(
			screen.getByText(/Le code de ton invitation est déjà saisi/),
		).toBeInTheDocument();
		expect(screen.getByLabelText("Code d’invitation")).toHaveValue(CODE);
		expect(acceptFlatInvite).not.toHaveBeenCalled();

		fireEvent.click(
			screen.getByRole("button", { name: "Rejoindre la colocation" }),
		);

		await waitFor(() =>
			expect(updateUser).toHaveBeenCalledWith({ flat_id: 12 }),
		);
		// The home page has the flat already.
		expect(queryClient.getQueryData(flatshareQuery(12).queryKey)).toEqual(flat);
		expect(acceptFlatInvite).toHaveBeenCalledWith({ invitation_code: CODE });
		expect(readPendingInvite()).toBeNull();
	});
});
