import { createQueryClient } from "@/api/queryClient";
import {
	createChecklist,
	deleteChecklist,
	fetchChecklists,
	updateChecklistName,
} from "@/api/services/checklistService";
import {
	createTask,
	deleteTasks,
	updateTask,
} from "@/api/services/taskService";
import ChecklistPage from "@/app/list/[listId]/page";
import ChecklistsPage from "@/app/list/page";
import { AppError } from "@/i18n/errors";
import {
	act,
	cleanup,
	fireEvent,
	screen,
	waitFor,
} from "@testing-library/react";
import { aChecklist } from "./fixtures/checklist";
import { logIn } from "./helpers/auth";
import { route, router } from "./helpers/navigation";
import { renderWithIntl } from "./helpers/render";

const mockNotFound = jest.fn(() => {
	throw new Error("not found page");
});
jest.mock("next/navigation", () => ({
	...jest.requireActual("./helpers/navigation").nextNavigation,
	notFound: () => mockNotFound(),
}));
jest.mock(
	"@/utils/auth/useAuth",
	() => jest.requireActual("./helpers/auth").useAuthModule,
);
jest.mock("@/api/services/checklistService", () => ({
	fetchChecklists: jest.fn(),
	createChecklist: jest.fn(),
	deleteChecklist: jest.fn(),
	updateChecklistName: jest.fn(),
}));
jest.mock("@/api/services/taskService", () => ({
	updateTask: jest.fn(),
	createTask: jest.fn(),
	deleteTasks: jest.fn(),
}));

const fetchLists = fetchChecklists as jest.Mock;
const task = (id: number, content: string, done = false) => ({
	id,
	todo: 1,
	content,
	done,
});
const shopping = aChecklist({
	id: 1,
	name: "Courses",
	updated_at: "2026-12-24T10:00:00Z",
	tasks: [task(11, "Pain"), task(12, "Lait", true), task(13, "Riz", true)],
});
const chores = aChecklist({
	id: 2,
	name: "Ménage",
	updated_at: "2026-12-26T10:00:00Z",
});

let confirm: jest.SpyInstance;

beforeEach(() => {
	jest.clearAllMocks();
	logIn();
	route.params = { listId: "1" };
	fetchLists.mockResolvedValue([shopping, chores]);
	confirm = jest.spyOn(window, "confirm").mockReturnValue(true);
});

afterEach(() => confirm.mockRestore());

const links = () =>
	screen.getAllByRole("link").map((link) => link.getAttribute("href"));
const openList = async (queryClient = createQueryClient()) => {
	renderWithIntl(<ChecklistPage />, { queryClient });
	await screen.findByRole("heading", { name: "Courses" });
	return queryClient;
};

describe("the page of the checklists", () => {
	it("shows the one changed last first", async () => {
		renderWithIntl(<ChecklistsPage />);

		await screen.findByText("Courses");
		expect(links()).toEqual(["/list/2", "/list/1"]);
	});

	it("says how many tasks are left in each one", async () => {
		fetchLists.mockResolvedValue([
			shopping,
			chores,
			aChecklist({ id: 3, tasks: [task(31, "Bail", true)] }),
			aChecklist({ id: 4, tasks: [task(41, "Vis"), task(42, "Colle")] }),
		]);
		renderWithIntl(<ChecklistsPage />);

		expect(await screen.findByText("1 tâche restante")).toBeVisible();
		expect(screen.getByText("Aucune tâche")).toBeVisible();
		expect(screen.getByText("Toutes les tâches sont faites")).toBeVisible();
		expect(screen.getByText("2 tâches restantes")).toBeVisible();
	});

	it("removes a deleted checklist without reading the others again", async () => {
		renderWithIntl(<ChecklistsPage />);
		await screen.findByText("Courses");

		fireEvent.click(
			screen.getByRole("button", { name: "Supprimer la liste Ménage" }),
		);

		await waitFor(() => expect(links()).toEqual(["/list/1"]));
		expect(deleteChecklist).toHaveBeenCalledWith(2);
		expect(fetchLists).toHaveBeenCalledTimes(1);
	});

	it("says so when the checklists cannot be loaded", async () => {
		fetchLists.mockRejectedValue(new AppError("listsFetchFailed"));
		renderWithIntl(<ChecklistsPage />);

		expect(await screen.findByRole("alert")).toBeVisible();
	});

	it("keeps what it shows, with the error, when a later read fails", async () => {
		const queryClient = createQueryClient();
		renderWithIntl(<ChecklistsPage />, { queryClient });
		await screen.findByText("Courses");
		fetchLists.mockRejectedValue(new AppError("listsFetchFailed"));

		await act(() => queryClient.invalidateQueries());

		expect(await screen.findByRole("alert")).toBeVisible();
		expect(screen.getByText("Courses")).toBeVisible();
	});

	it("opens a new checklist without asking the API for it", async () => {
		const queryClient = createQueryClient();
		const created = aChecklist({ id: 3, name: "Vacances" });
		(createChecklist as jest.Mock).mockResolvedValue(created);
		renderWithIntl(<ChecklistsPage />, { queryClient });
		await screen.findByText("Courses");

		fireEvent.click(screen.getByRole("button", { name: "Créer une liste" }));
		fireEvent.click(
			await screen.findByRole("button", { name: "Créer la liste" }),
		);

		await waitFor(() => expect(router.push).toHaveBeenCalledWith("/list/3"));
		cleanup();
		route.params = { listId: "3" };
		renderWithIntl(<ChecklistPage />, { queryClient });
		expect(screen.getByRole("heading", { name: "Vacances" })).toBeVisible();
		expect(fetchLists).toHaveBeenCalledTimes(1);
	});
});

describe("the page of one checklist", () => {
	it("shows at once a checklist the list page has read", async () => {
		const queryClient = createQueryClient();
		renderWithIntl(<ChecklistsPage />, { queryClient });
		await screen.findByText("Courses");
		cleanup();

		renderWithIntl(<ChecklistPage />, { queryClient });

		expect(screen.getByRole("heading", { name: "Courses" })).toBeVisible();
		expect(fetchLists).toHaveBeenCalledTimes(1);
	});

	it("checks a task, and still shows it checked when the page opens again", async () => {
		const queryClient = await openList();

		fireEvent.click(screen.getByRole("checkbox", { name: "Pain" }));

		await waitFor(() =>
			expect(screen.getByRole("checkbox", { name: "Pain" })).toBeChecked(),
		);
		expect(updateTask).toHaveBeenCalledWith(1, 11, { done: true });
		cleanup();
		await openList(queryClient);
		expect(screen.getByRole("checkbox", { name: "Pain" })).toBeChecked();
		expect(fetchLists).toHaveBeenCalledTimes(1);
	});

	it("adds a task", async () => {
		(createTask as jest.Mock).mockResolvedValue(task(14, "Café"));
		await openList();

		const field = screen.getByRole("textbox");
		fireEvent.change(field, { target: { value: "Café" } });
		fireEvent.submit(field.closest("form") as HTMLFormElement);

		expect(await screen.findByRole("checkbox", { name: "Café" })).toBeVisible();
		expect(field).toHaveValue("");
	});

	it("adds a task once when sent twice, and keeps the next one being typed", async () => {
		let answer = (_: unknown) => {};
		(createTask as jest.Mock).mockReturnValue(
			new Promise((resolve) => {
				answer = resolve;
			}),
		);
		await openList();
		const field = screen.getByRole("textbox");
		const form = field.closest("form") as HTMLFormElement;

		fireEvent.change(field, { target: { value: "Café" } });
		fireEvent.submit(form);
		fireEvent.submit(form);
		fireEvent.change(field, { target: { value: "Thé" } });
		answer(task(14, "Café"));

		expect(await screen.findByRole("checkbox", { name: "Café" })).toBeVisible();
		expect(createTask).toHaveBeenCalledTimes(1);
		expect(field).toHaveValue("Thé");
		expect(screen.getByRole("button", { name: "Ajouter" })).toBeEnabled();
	});

	it("corrects the text of a task", async () => {
		(updateTask as jest.Mock).mockResolvedValue(task(11, "Pain complet"));
		await openList();

		fireEvent.click(
			screen.getByRole("button", { name: "Modifier la tâche Pain" }),
		);
		fireEvent.change(screen.getByLabelText("Texte de la tâche"), {
			target: { value: "Pain complet" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

		expect(
			await screen.findByRole("checkbox", { name: "Pain complet" }),
		).toBeVisible();
		expect(updateTask).toHaveBeenCalledWith(1, 11, { content: "Pain complet" });
		expect(fetchLists).toHaveBeenCalledTimes(1);
	});

	it("keeps the page and what was typed when a correction is refused", async () => {
		(updateTask as jest.Mock).mockRejectedValue(new AppError("updateFailed"));
		await openList();

		fireEvent.click(
			screen.getByRole("button", { name: "Modifier la tâche Pain" }),
		);
		fireEvent.change(screen.getByLabelText("Texte de la tâche"), {
			target: { value: "Brioche" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

		expect(await screen.findByRole("alert")).toBeVisible();
		expect(screen.getByLabelText("Texte de la tâche")).toHaveValue("Brioche");
		expect(screen.getByRole("heading", { name: "Courses" })).toBeVisible();
	});

	it("deletes the checked tasks only", async () => {
		await openList();

		fireEvent.click(screen.getByRole("button", { name: "Sélection" }));

		await waitFor(() =>
			expect(screen.getAllByRole("checkbox")).toHaveLength(1),
		);
		// One call for the two of them.
		expect((deleteTasks as jest.Mock).mock.calls).toEqual([[1, [12, 13]]]);
	});

	it("reads the checklists again when a deletion failed", async () => {
		await openList();
		(deleteTasks as jest.Mock).mockRejectedValue(new AppError("deleteFailed"));

		fireEvent.click(screen.getByRole("button", { name: "Sélection" }));

		expect(await screen.findByRole("alert")).toBeVisible();
		await waitFor(() => expect(fetchLists).toHaveBeenCalledTimes(2));
	});

	it("renames the checklist", async () => {
		(updateChecklistName as jest.Mock).mockResolvedValue({
			...shopping,
			name: "Marché",
		});
		await openList();

		fireEvent.click(screen.getByRole("button", { name: "Renommer la liste" }));
		fireEvent.change(screen.getByDisplayValue("Courses"), {
			target: { value: "Marché" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

		expect(
			await screen.findByRole("heading", { name: "Marché" }),
		).toBeVisible();
	});

	it("goes back to the name of the checklist when the renaming is cancelled", async () => {
		await openList();

		fireEvent.click(screen.getByRole("button", { name: "Renommer la liste" }));
		fireEvent.change(screen.getByDisplayValue("Courses"), {
			target: { value: "Marché" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Annuler" }));

		expect(screen.getByRole("heading", { name: "Courses" })).toBeVisible();
	});

	it("is not found when the flat does not have it", async () => {
		const logged = jest.spyOn(console, "error").mockImplementation(() => {});
		route.params = { listId: "99" };
		const queryClient = createQueryClient();
		await queryClient.fetchQuery({
			queryKey: ["flat", 2, "checklists"],
			queryFn: () => [shopping],
		});

		expect(() => renderWithIntl(<ChecklistPage />, { queryClient })).toThrow(
			"not found page",
		);
		logged.mockRestore();
	});
});
