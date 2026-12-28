import { savePreferences } from "@/api/services/userService";
import { WritingStyleSwitch } from "@/app/components/customsComponents/settings/WritingStyleSwitch";
import { AppError } from "@/i18n/errors";
import { fireEvent, screen } from "@testing-library/react";
import { LoggedIn } from "./helpers/auth";
import { clearCookies } from "./helpers/cookies";
import { router } from "./helpers/navigation";
import { renderWithIntl } from "./helpers/render";

jest.mock(
	"next/navigation",
	() => jest.requireActual("./helpers/navigation").nextNavigation,
);
jest.mock("@/api/services/userService", () => ({
	savePreferences: jest.fn(() => Promise.resolve()),
}));

const save = savePreferences as jest.Mock;
const { refresh } = router;

beforeEach(() => {
	clearCookies();
	refresh.mockClear();
	save.mockClear();
});

describe("WritingStyleSwitch", () => {
	it("offers both writing styles, standard by default", () => {
		renderWithIntl(<WritingStyleSwitch />);

		const select = screen.getByLabelText("Écriture");
		expect(select).toHaveValue("standard");
		expect(screen.getByRole("option", { name: "Standard" })).toBeVisible();
		expect(screen.getByRole("option", { name: "Inclusive" })).toBeVisible();
	});

	it("shows the writing style the user chose", () => {
		renderWithIntl(<WritingStyleSwitch />, { writingStyle: "inclusive" });

		expect(screen.getByLabelText("Écriture")).toHaveValue("inclusive");
	});

	it("keeps the choice in the cookie and asks for the page again", () => {
		renderWithIntl(<WritingStyleSwitch />);

		fireEvent.change(screen.getByLabelText("Écriture"), {
			target: { value: "inclusive" },
		});

		expect(document.cookie).toContain("writing=inclusive");
		expect(refresh).toHaveBeenCalled();
	});

	it("is hidden for a language that has no inclusive variant", () => {
		const { container } = renderWithIntl(<WritingStyleSwitch />, {
			locale: "en",
			writingStyle: "inclusive",
		});

		expect(container).toBeEmptyDOMElement();
	});

	it("uses the cookie alone for a logged-out visitor", () => {
		renderWithIntl(<WritingStyleSwitch />);

		fireEvent.change(screen.getByLabelText("Écriture"), {
			target: { value: "inclusive" },
		});

		expect(document.cookie).toContain("writing=inclusive");
		expect(save).not.toHaveBeenCalled();
	});

	it("saves the choice in the account of a logged-in user", () => {
		renderWithIntl(
			<LoggedIn>
				<WritingStyleSwitch />
			</LoggedIn>,
		);

		fireEvent.change(screen.getByLabelText("Écriture"), {
			target: { value: "inclusive" },
		});

		expect(save).toHaveBeenCalledWith(4, { writing_style: "inclusive" });
		expect(document.cookie).toContain("writing=inclusive");
		expect(refresh).toHaveBeenCalled();
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
	});

	it("still switches when the choice cannot be saved, and says so", async () => {
		save.mockRejectedValueOnce(new AppError("preferencesSaveFailed"));
		renderWithIntl(
			<LoggedIn>
				<WritingStyleSwitch />
			</LoggedIn>,
		);

		fireEvent.change(screen.getByLabelText("Écriture"), {
			target: { value: "inclusive" },
		});

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"n’a pas pu être enregistré dans ton compte",
		);
		expect(document.cookie).toContain("writing=inclusive");
		expect(refresh).toHaveBeenCalled();
	});
});
