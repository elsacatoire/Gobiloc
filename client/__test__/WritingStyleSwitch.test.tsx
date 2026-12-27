import { WritingStyleSwitch } from "@/app/components/customsComponents/settings/WritingStyleSwitch";
import { fireEvent, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { renderWithIntl } from "./helpers/render";

const refresh = jest.fn();
jest.mock("next/navigation", () => ({
	useRouter: () => ({ refresh }),
}));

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
});
