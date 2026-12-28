import InlineEdit from "@/app/components/customsComponents/common/InlineEdit";
import { AppError } from "@/i18n/errors";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithIntl } from "./helpers/render";

const onSave = jest.fn();
const onClose = jest.fn();
const field = () => screen.getByLabelText("Nom");
const type = (value: string) =>
	fireEvent.change(field(), { target: { value } });
const save = () =>
	fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

beforeEach(() => {
	onSave.mockResolvedValue(undefined);
	renderWithIntl(
		<InlineEdit
			label="Nom"
			value="Courses"
			maxLength={50}
			onSave={onSave}
			onClose={onClose}
		/>,
	);
});

describe("InlineEdit", () => {
	it("starts from the text, ready to type", () => {
		expect(field()).toHaveValue("Courses");
		expect(field()).toHaveFocus();
	});

	it("saves the trimmed text, then closes", async () => {
		type("  Marché ");
		save();

		await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
		expect(onSave).toHaveBeenCalledWith("Marché");
	});

	it("calls nothing when the text has not changed", () => {
		save();

		expect(onSave).not.toHaveBeenCalled();
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it("refuses an empty text", () => {
		type("   ");
		save();

		expect(screen.getByRole("alert")).toBeVisible();
		expect(onSave).not.toHaveBeenCalled();
		expect(onClose).not.toHaveBeenCalled();
	});

	it("keeps what was typed when the API refuses it", async () => {
		onSave.mockRejectedValue(new AppError("updateFailed"));
		type("Marché");
		save();

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"La modification a échoué. Réessaie.",
		);
		expect(field()).toHaveValue("Marché");
		expect(onClose).not.toHaveBeenCalled();
	});

	it("gives up with Escape or the button", () => {
		type("Marché");
		fireEvent.keyDown(field(), { key: "Escape" });
		fireEvent.click(screen.getByRole("button", { name: "Annuler" }));

		expect(onClose).toHaveBeenCalledTimes(2);
		expect(onSave).not.toHaveBeenCalled();
	});
});
