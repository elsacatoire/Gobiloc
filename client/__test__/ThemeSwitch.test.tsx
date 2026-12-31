import { savePreferences } from "@/api/services/userService";
import ThemeSwitch from "@/app/components/settings/ThemeSwitch";
import { ThemeProvider } from "@/context/ThemeContext";
import { resolveTheme, themeClass } from "@/utils/theme";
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

beforeEach(clearCookies);

describe("ThemeSwitch", () => {
	it("follows the device until a theme is chosen", () => {
		renderWithIntl(<ThemeSwitch />);

		expect(screen.getByLabelText("Thème")).toHaveValue("system");
		expect(
			screen.getAllByRole("option").map((option) => option.textContent),
		).toEqual(["Automatique", "Clair", "Sombre"]);
	});

	it("shows the theme the page was rendered with", () => {
		renderWithIntl(
			<ThemeProvider theme="dark">
				<ThemeSwitch />
			</ThemeProvider>,
		);

		expect(screen.getByLabelText("Thème")).toHaveValue("dark");
	});

	it("keeps the choice in the cookie of this device, not in the account", () => {
		renderWithIntl(
			<LoggedIn>
				<ThemeSwitch />
			</LoggedIn>,
		);

		fireEvent.change(screen.getByLabelText("Thème"), {
			target: { value: "dark" },
		});

		expect(document.cookie).toContain("theme=dark");
		expect(router.refresh).toHaveBeenCalled();
		expect(savePreferences).not.toHaveBeenCalled();
	});
});

describe("the theme of a page", () => {
	it.each([
		["dark", "dark"],
		["light", "light"],
		["system", undefined],
		[undefined, undefined],
		["purple", undefined],
	])("with the cookie %p, <html> has the class %p", (cookie, expected) => {
		expect(themeClass(resolveTheme(cookie))).toBe(expected);
	});
});
