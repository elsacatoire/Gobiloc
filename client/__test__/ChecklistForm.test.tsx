import { renderWithIntl } from "@/__test__/helpers/render";
import { createChecklist } from "@/api/services/checklistService";
import { ChecklistForm } from "@/app/list/components/ListForm";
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

	it("shows the error when the API refuses", async () => {
		create.mockRejectedValue(new AppError("listCreateFailed"));

		submitNamed("Courses");

		expect(await screen.findByRole("alert")).toBeInTheDocument();
		expect(onSuccess).not.toHaveBeenCalled();
	});
});
