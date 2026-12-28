import { sendProfileSuggestion } from "@/api/services/profileSuggestionService";
import ProfileSuggestionCard from "@/app/profile/components/ProfileSuggestionCard";
import { AppError } from "@/i18n/errors";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { renderWithIntl } from "./helpers/render";

jest.mock("@/api/services/profileSuggestionService", () => ({
	sendProfileSuggestion: jest.fn(),
}));

const send = sendProfileSuggestion as jest.Mock;

// Testing Library reads the non-breaking space before "!" as a plain space.
const sent = "Merci ! Ta suggestion est envoyée à l’équipe.";

const fill = (kind: string, text: string) => {
	fireEvent.change(screen.getByLabelText("Sujet"), { target: { value: kind } });
	fireEvent.change(screen.getByLabelText("Suggestion"), {
		target: { value: text },
	});
};
const submit = () =>
	fireEvent.click(
		screen.getByRole("button", { name: "Envoyer ma suggestion" }),
	);

beforeEach(() => {
	send.mockReset();
	send.mockResolvedValue(undefined);
});

describe("ProfileSuggestionCard", () => {
	it("offers the four subjects and preselects none", () => {
		renderWithIntl(<ProfileSuggestionCard />);

		expect(screen.getByLabelText("Sujet")).toHaveValue("");
		expect(
			screen.getAllByRole("option").map((option) => option.textContent),
		).toEqual([
			"Choisir un sujet",
			"Un régime alimentaire",
			"Une allergie alimentaire",
			"Un genre",
			"Des pronoms",
		]);
		expect(screen.getByLabelText("Suggestion")).toHaveAttribute(
			"maxLength",
			"100",
		);
	});

	it("sends the suggestion, confirms it and empties the form", async () => {
		renderWithIntl(<ProfileSuggestionCard />);

		fill("allergen", "  Kiwi ");
		submit();

		expect(await screen.findByText(sent)).toBeInTheDocument();
		expect(send).toHaveBeenCalledWith({
			kind: "allergen",
			text: "Kiwi",
			language: "fr",
		});
		expect(screen.getByLabelText("Sujet")).toHaveValue("");
		expect(screen.getByLabelText("Suggestion")).toHaveValue("");
	});

	it("sends the language of the interface", async () => {
		renderWithIntl(<ProfileSuggestionCard />, { locale: "en" });

		fireEvent.change(screen.getByLabelText("Subject"), {
			target: { value: "pronouns" },
		});
		fireEvent.change(screen.getByLabelText("Suggestion"), {
			target: { value: "ze/zir" },
		});
		fireEvent.click(screen.getByRole("button", { name: "Send my suggestion" }));

		expect(
			await screen.findByText(
				"Thank you! Your suggestion has been sent to the team.",
			),
		).toBeInTheDocument();
		expect(send).toHaveBeenCalledWith({
			kind: "pronouns",
			text: "ze/zir",
			language: "en",
		});
	});

	it.each([
		["", "Kiwi"],
		["allergen", "   "],
	])("asks for a subject and a text before sending", (kind, text) => {
		renderWithIntl(<ProfileSuggestionCard />);

		fill(kind, text);
		submit();

		expect(screen.getByRole("alert")).toHaveTextContent(
			"Choisis un sujet et écris ta suggestion.",
		);
		expect(send).not.toHaveBeenCalled();
	});

	it("says when sending fails, and keeps what was written", async () => {
		send.mockRejectedValue(new AppError("suggestionLimitReached"));
		renderWithIntl(<ProfileSuggestionCard />);

		fill("diet", "Halal");
		submit();

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Tu as envoyé beaucoup de suggestions aujourd’hui. Réessaie demain.",
		);
		expect(screen.getByLabelText("Suggestion")).toHaveValue("Halal");
		expect(screen.queryByText(sent)).not.toBeInTheDocument();
	});

	it("shows that the suggestion is being sent", async () => {
		let finish: () => void = () => {};
		send.mockReturnValue(
			new Promise<void>((resolve) => {
				finish = resolve;
			}),
		);
		renderWithIntl(<ProfileSuggestionCard />);

		fill("gender", "Demi-girl");
		submit();

		expect(screen.getByRole("button", { name: "Envoi…" })).toBeDisabled();
		finish();
		await waitFor(() =>
			expect(
				screen.getByRole("button", { name: "Envoyer ma suggestion" }),
			).toBeEnabled(),
		);
	});
});
