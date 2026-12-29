import { createQueryClient } from "@/api/queryClient";
import { fetchFlatBudgets } from "@/api/services/budgetService";
import { fetchChecklists } from "@/api/services/checklistService";
import {
	fetchFlatshare,
	leaveFlat,
	updateFlat,
} from "@/api/services/flatService";
import { fetchCurrentUser, updateProfile } from "@/api/services/userService";
import ExpensePage from "@/app/expense/page";
import FlatmatePage from "@/app/flatmate/[id]/page";
import ChecklistsPage from "@/app/list/page";
import HomePage from "@/app/page";
import ProfilePage from "@/app/profile/page";
import { AppError } from "@/i18n/errors";
import { type QueryClient, focusManager } from "@tanstack/react-query";
import {
	act,
	cleanup,
	fireEvent,
	screen,
	waitFor,
} from "@testing-library/react";
import { aBudget, anExpense } from "./fixtures/budget";
import { aChecklist } from "./fixtures/checklist";
import { aFlat, aFlatmate } from "./fixtures/flat";
import { aUser } from "./fixtures/user";
import { authActions, logIn } from "./helpers/auth";
import { route } from "./helpers/navigation";
import { renderWithIntl } from "./helpers/render";

// What the pages share: a visit that goes from page to page, with one cache.

jest.mock(
	"next/navigation",
	() => jest.requireActual("./helpers/navigation").nextNavigation,
);
jest.mock(
	"@/utils/auth/useAuth",
	() => jest.requireActual("./helpers/auth").useAuthModule,
);
jest.mock("@/api/services/budgetService", () => ({
	fetchFlatBudgets: jest.fn(),
}));
jest.mock("@/api/services/checklistService", () => ({
	fetchChecklists: jest.fn(),
}));
jest.mock("@/api/services/flatService", () => ({
	fetchFlatshare: jest.fn(),
	leaveFlat: jest.fn(),
	updateFlat: jest.fn(),
}));
jest.mock("@/api/services/userService", () => ({
	fetchCurrentUser: jest.fn(),
	updateProfile: jest.fn(),
}));

const reads = {
	budgets: fetchFlatBudgets as jest.Mock,
	checklists: fetchChecklists as jest.Mock,
	flat: fetchFlatshare as jest.Mock,
	account: fetchCurrentUser as jest.Mock,
};
const callCounts = () =>
	Object.fromEntries(
		Object.entries(reads).map(([name, read]) => [name, read.mock.calls.length]),
	);

let queryClient: QueryClient;

// Leaves the page that is shown and opens another one.
const open = (page: React.ReactElement) => {
	cleanup();
	renderWithIntl(page, { queryClient });
};

beforeEach(() => {
	jest.clearAllMocks();
	queryClient = createQueryClient();
	logIn();
	route.params = { id: "7" };
	reads.budgets.mockResolvedValue([
		aBudget({ expenses: [anExpense({ user: 7 })] }),
	]);
	reads.checklists.mockResolvedValue([
		aChecklist({ id: 1, name: "Courses" }),
		aChecklist({ id: 2, name: "Ménage", updated_at: "2026-12-26T10:00:00Z" }),
		aChecklist({ id: 3, name: "Vieille", updated_at: "2026-01-01T10:00:00Z" }),
	]);
	reads.flat.mockResolvedValue(aFlat({ users: [aFlatmate({ id: 7 })] }));
	reads.account.mockResolvedValue(aUser());
});

describe("a visit of the app", () => {
	it("reads each thing once, whatever the number of pages that show it", async () => {
		open(<HomePage />);
		await screen.findByText(/Courses/);
		await screen.findByText("sam");
		expect(callCounts()).toEqual({
			budgets: 0,
			checklists: 1,
			flat: 1,
			account: 0,
		});

		open(<ChecklistsPage />);
		expect(screen.getByText("Courses")).toBeVisible();
		open(<FlatmatePage />);
		expect(screen.getByRole("heading", { name: "sam" })).toBeVisible();
		open(<ExpensePage />);
		await screen.findByLabelText("Budget affiché");
		open(<ProfilePage />);
		await screen.findByRole("heading", { name: "jane" });
		open(<HomePage />);
		expect(screen.getByText("sam")).toBeVisible();

		expect(callCounts()).toEqual({
			budgets: 1,
			checklists: 1,
			flat: 1,
			account: 1,
		});
	});
});

describe("the home page", () => {
	it("shows the two checklists changed last", async () => {
		open(<HomePage />);

		await screen.findByText(/Ménage/);
		expect(screen.getByText(/Courses/)).toBeVisible();
		expect(screen.queryByText(/Vieille/)).not.toBeInTheDocument();
	});

	it("shows the flatmates even when the checklists cannot be read", async () => {
		reads.checklists.mockRejectedValue(new AppError("listsFetchFailed"));
		open(<HomePage />);

		expect(await screen.findByText("sam")).toBeVisible();
		expect(await screen.findByRole("alert")).toBeVisible();
	});

	it("reads nothing for a user with no flat", async () => {
		logIn({ flat_id: null });
		open(<HomePage />);
		await act(async () => {});

		expect(callCounts()).toMatchObject({ checklists: 0, flat: 0 });
	});

	it("reads again when the user comes back to the app after a while", async () => {
		open(<HomePage />);
		await screen.findByText("sam");
		const comeBack = async () => {
			await act(async () => {
				focusManager.setFocused(false);
				focusManager.setFocused(true);
			});
		};

		await comeBack();
		expect(reads.checklists).toHaveBeenCalledTimes(1);

		const later = Date.now() + 60_000;
		const clock = jest.spyOn(Date, "now").mockReturnValue(later);
		await comeBack();
		expect(reads.checklists).toHaveBeenCalledTimes(2);
		clock.mockRestore();
		focusManager.setFocused(undefined);
	});
});

describe("the profile page", () => {
	it("shows a saved name with the answer of the API alone", async () => {
		(updateProfile as jest.Mock).mockResolvedValue(
			aUser({ username: "janet", avatar: "avatar1" }),
		);
		open(<ProfilePage />);
		await screen.findByRole("heading", { name: "jane" });

		fireEvent.click(screen.getByRole("button", { name: "Modifier le profil" }));
		fireEvent.submit(
			(await screen.findByRole("dialog")).querySelector(
				"form",
			) as HTMLFormElement,
		);

		expect(await screen.findByText("@janet")).toBeInTheDocument();
		expect(reads.account).toHaveBeenCalledTimes(1);
		expect(authActions.updateUser).toHaveBeenCalledWith({
			username: "janet",
			avatar: "avatar1",
		});

		// The flatmates see the new name: the flat is read again.
		open(<HomePage />);
		await waitFor(() => expect(reads.flat).toHaveBeenCalledTimes(2));
	});

	it("changes the name and the description of the flat", async () => {
		(updateFlat as jest.Mock).mockResolvedValue(
			aFlat({ name: "Les Coraux", description: null }),
		);
		open(<ProfilePage />);

		fireEvent.click(
			await screen.findByRole("button", { name: "Modifier la colocation" }),
		);
		fireEvent.change(await screen.findByLabelText("Nom de la colocation"), {
			target: { value: " Les Coraux " },
		});
		fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

		expect(await screen.findByText(/Les Coraux/)).toBeInTheDocument();
		expect(updateFlat).toHaveBeenCalledWith({
			name: "Les Coraux",
			description: null,
		});
		expect(reads.flat).toHaveBeenCalledTimes(1);
	});

	it("refuses a flat without a name", async () => {
		open(<ProfilePage />);

		fireEvent.click(
			await screen.findByRole("button", { name: "Modifier la colocation" }),
		);
		fireEvent.change(await screen.findByLabelText("Nom de la colocation"), {
			target: { value: " " },
		});
		fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Donne un nom à ta colocation.",
		);
		expect(updateFlat).not.toHaveBeenCalled();
	});

	it("forgets the data of the flat when the user leaves it", async () => {
		const confirm = jest.spyOn(window, "confirm").mockReturnValue(true);
		(leaveFlat as jest.Mock).mockResolvedValue(undefined);
		queryClient.setQueryData(["flat", 2, "checklists"], [aChecklist()]);
		open(<ProfilePage />);

		fireEvent.click(await screen.findByRole("button", { name: /Quitter/ }));

		await waitFor(() =>
			expect(authActions.updateUser).toHaveBeenCalledWith({ flat_id: null }),
		);
		expect(queryClient.getQueryData(["flat", 2, "checklists"])).toBeUndefined();
		confirm.mockRestore();
	});
});
