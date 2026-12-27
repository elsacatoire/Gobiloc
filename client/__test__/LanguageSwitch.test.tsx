import { LanguageSwitch } from "@/app/components/customsComponents/settings/LanguageSwitch";
import { fireEvent, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { renderWithIntl } from "./helpers/render";

const refresh = jest.fn();
jest.mock("next/navigation", () => ({
	useRouter: () => ({ refresh }),
}));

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
});
