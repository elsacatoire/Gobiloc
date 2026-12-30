import { useConfirm } from "@/context/ConfirmProvider";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { answerConfirm } from "./helpers/confirm";
import { renderWithIntl } from "./helpers/render";

const onAnswer = jest.fn();

const DeleteButton = () => {
	const confirm = useConfirm();
	const ask = async () =>
		onAnswer(
			await confirm({
				title: "Supprimer ?",
				text: "C’est définitif.",
				action: "Oui",
			}),
		);
	return (
		<button type="button" onClick={ask}>
			Demander
		</button>
	);
};

beforeEach(() => {
	onAnswer.mockReset();
	renderWithIntl(<DeleteButton />);
	screen.getByRole("button", { name: "Demander" }).focus();
	fireEvent.click(screen.getByRole("button", { name: "Demander" }));
});

describe("useConfirm", () => {
	it("asks the question with what follows, and starts on Cancel", async () => {
		const dialog = await screen.findByRole("alertdialog", {
			name: "Supprimer ?",
		});

		expect(dialog).toHaveAccessibleDescription("C’est définitif.");
		expect(screen.getByRole("button", { name: "Annuler" })).toHaveFocus();
	});

	it.each([
		["Oui", true],
		["Annuler", false],
	])("answers the button %s with %s", async (button, answer) => {
		await answerConfirm(button);

		await waitFor(() => expect(onAnswer.mock.calls).toEqual([[answer]]));
		expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
	});

	it("takes Escape for a no, and gives the focus back", async () => {
		fireEvent.keyDown(await screen.findByRole("alertdialog"), {
			key: "Escape",
		});

		await waitFor(() => expect(onAnswer.mock.calls).toEqual([[false]]));
		await waitFor(() =>
			expect(screen.getByRole("button", { name: "Demander" })).toHaveFocus(),
		);
	});

	it("can ask again", async () => {
		await answerConfirm("Annuler");
		await waitFor(() => expect(onAnswer).toHaveBeenCalled());

		fireEvent.click(screen.getByRole("button", { name: "Demander" }));
		await answerConfirm("Oui");

		await waitFor(() => expect(onAnswer).toHaveBeenLastCalledWith(true));
	});
});
