import { savePreferences } from "@/api/services/userService";
import { WritingStyleSwitch } from "@/app/components/customsComponents/settings/WritingStyleSwitch";
import AuthContext from "@/context/AuthContext";
import { AppError } from "@/i18n/errors";
import type { DecodedToken } from "@/types/TokenType";
import { fireEvent, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { type ContextType, useContext } from "react";
import { clearCookies } from "./helpers/cookies";
import { renderWithIntl } from "./helpers/render";

const refresh = jest.fn();
jest.mock("next/navigation", () => ({
	useRouter: () => ({ refresh }),
}));
jest.mock("@/api/services/userService", () => ({
	savePreferences: jest.fn(() => Promise.resolve()),
}));

const save = savePreferences as jest.Mock;

// Gives the switch a logged-in user.
const LoggedIn = ({ children }: { children: React.ReactNode }) => {
	const value: ContextType<typeof AuthContext> = {
		...useContext(AuthContext),
		user: { user_id: 4, username: "jane", flat_id: null } as DecodedToken,
	};
	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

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
			"n'a pas pu être enregistré dans votre compte",
		);
		expect(document.cookie).toContain("writing=inclusive");
		expect(refresh).toHaveBeenCalled();
	});
});
