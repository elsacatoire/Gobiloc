import { act, fireEvent, screen, within } from "@testing-library/react";

// Answers the dialog that asks before a deletion, by the name of a button, and
// returns what it asked.
export const answerConfirm = async (button: string) => {
	const dialog = await screen.findByRole("alertdialog");
	const title = within(dialog).getByRole("heading").textContent;
	const asked = `${title} ${dialog.querySelector("p")?.textContent}`;
	const answer = within(dialog).getByRole("button", { name: button });
	// What follows the answer runs a moment after the click.
	await act(async () => fireEvent.click(answer));
	return asked;
};
