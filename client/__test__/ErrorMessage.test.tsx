import ErrorMessage from "@/app/components/customsComponents/common/ErrorMessage";
import { screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { renderWithIntl } from "./helpers/render";

describe("ErrorMessage", () => {
	it("shows the message of the key, announced to screen readers", () => {
		renderWithIntl(<ErrorMessage error="forbidden" />);

		expect(screen.getByRole("alert")).toHaveTextContent(
			"Tu n’as pas accès à ces données.",
		);
	});

	it("shows it in the language of the reader", () => {
		renderWithIntl(<ErrorMessage error="forbidden" />, { locale: "en" });

		expect(screen.getByRole("alert")).not.toHaveTextContent("Tu n’as pas");
	});

	it("shows nothing without an error", () => {
		const { container } = renderWithIntl(<ErrorMessage error={null} />);

		expect(container).toBeEmptyDOMElement();
	});

	it("takes where it sits from the caller, and keeps its look", () => {
		renderWithIntl(<ErrorMessage error="forbidden" className="w-full" />);

		expect(screen.getByRole("alert")).toHaveClass("w-full", "text-red-700");
	});
});
