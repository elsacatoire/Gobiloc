import { renderWithIntl } from "@/__test__/helpers/render";
import { createChecklist } from "@/api/services/checklistService";
import { ChecklistForm } from "@/app/list/components/ChecklistForm";
import { AppError } from "@/i18n/errors";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { aChecklist } from "./fixtures/checklist";

jest.mock("@/api/services/checklistService", () => ({
	createChecklist: jest.fn(),
}));

const create = createChecklist as jest.Mock;
const onSuccess = jest.fn();

const submitNamed = (name: string) => {
	fireEvent.change(screen.getByLabelText("Nom de la liste"), {
		target: { value: name },
	});
	fireEvent.click(screen.getByRole("button", { name: "Créer la liste" }));
};

beforeEach(() => {
	renderWithIntl(<ChecklistForm onSuccess={onSuccess} />);
});

describe("ChecklistForm", () => {
	// The flat is the one of the URL: the API ignores one sent in the body.
	it("sends the name and the category, and nothing else", async () => {
		create.mockResolvedValue(aChecklist({ id: 12 }));

		submitNamed("Courses");

		await waitFor(() =>
			expect(onSuccess).toHaveBeenCalledWith(aChecklist({ id: 12 })),
		);
		expect(create).toHaveBeenCalledWith({ name: "Courses", category: null });
	});

	it("sends the type of the list when one is chosen", async () => {
		create.mockResolvedValue(aChecklist({ id: 12 }));

		fireEvent.change(screen.getByRole("combobox"), { target: { value: "2" } });
		submitNamed("Ménage");

		await waitFor(() =>
			expect(create).toHaveBeenCalledWith({ name: "Ménage", category: 2 }),
		);
	});

	it("shows the error when the API refuses", async () => {
		create.mockRejectedValue(new AppError("listCreateFailed"));

		submitNamed("Courses");

		expect(await screen.findByRole("alert")).toBeInTheDocument();
		expect(onSuccess).not.toHaveBeenCalled();
		// It can be sent again.
		expect(
			screen.getByRole("button", { name: "Créer la liste" }),
		).toBeEnabled();
	});

	it("creates one checklist when the button is pressed twice", async () => {
		create.mockResolvedValue(aChecklist({ id: 12 }));
		const button = screen.getByRole("button", { name: "Créer la liste" });

		submitNamed("Courses");
		fireEvent.click(button);
		await waitFor(() => expect(onSuccess).toHaveBeenCalled());
		// The page of the checklist is about to open.
		fireEvent.click(button);

		expect(create).toHaveBeenCalledTimes(1);
	});
});
