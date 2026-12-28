import { savePreferences } from "@/api/services/userService";
import { LanguageSwitch } from "@/app/components/customsComponents/settings/LanguageSwitch";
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

describe("LanguageSwitch", () => {
	it("offers every language, named in itself", () => {
		renderWithIntl(<LanguageSwitch />);

		const select = screen.getByLabelText("Langue");
		expect(select).toHaveValue("fr");
		expect(screen.getByRole("option", { name: "Français" })).toBeVisible();
		expect(screen.getByRole("option", { name: "English" })).toBeVisible();
	});

	it("keeps the choice in the cookie and asks for the page again", () => {
		renderWithIntl(<LanguageSwitch />);

		fireEvent.change(screen.getByLabelText("Langue"), {
			target: { value: "en" },
		});

		expect(document.cookie).toContain("locale=en");
		expect(refresh).toHaveBeenCalled();
	});

	it("uses the cookie alone for a logged-out visitor", () => {
		renderWithIntl(<LanguageSwitch />);

		fireEvent.change(screen.getByLabelText("Langue"), {
			target: { value: "en" },
		});

		expect(document.cookie).toContain("locale=en");
		expect(save).not.toHaveBeenCalled();
	});

	it("saves the choice in the account of a logged-in user", () => {
		renderWithIntl(
			<LoggedIn>
				<LanguageSwitch />
			</LoggedIn>,
		);

		fireEvent.change(screen.getByLabelText("Langue"), {
			target: { value: "en" },
		});

		expect(save).toHaveBeenCalledWith(4, { language: "en" });
		expect(document.cookie).toContain("locale=en");
		expect(refresh).toHaveBeenCalled();
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
	});

	it("still switches when the choice cannot be saved, and says so", async () => {
		save.mockRejectedValueOnce(new AppError("preferencesSaveFailed"));
		renderWithIntl(
			<LoggedIn>
				<LanguageSwitch />
			</LoggedIn>,
		);

		fireEvent.change(screen.getByLabelText("Langue"), {
			target: { value: "en" },
		});

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"n’a pas pu être enregistré dans ton compte",
		);
		expect(document.cookie).toContain("locale=en");
		expect(refresh).toHaveBeenCalled();
	});
});
