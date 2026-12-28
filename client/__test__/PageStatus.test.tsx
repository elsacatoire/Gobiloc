import PageStatus from "@/app/components/customsComponents/common/PageStatus";
import { screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { renderWithIntl } from "./helpers/render";
import { plainSpaces } from "./helpers/spaces";

describe("PageStatus", () => {
	it("says that the page is loading", () => {
		renderWithIntl(<PageStatus isLoading />);

		expect(screen.getByText("Chargement…")).toBeVisible();
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
	});

	it("shows the error of the load, announced to screen readers", () => {
		renderWithIntl(<PageStatus error="forbidden" />);

		expect(plainSpaces(screen.getByRole("alert").textContent ?? "")).toBe(
			"Erreur : Tu n’as pas accès à ces données.",
		);
	});

	it("shows the loading alone while a load is in progress", () => {
		renderWithIntl(<PageStatus isLoading error="forbidden" />);

		expect(screen.getByText("Chargement…")).toBeVisible();
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
	});

	it("shows nothing when the page has its data", () => {
		const { container } = renderWithIntl(
			<PageStatus isLoading={false} error={null} />,
		);

		expect(container).toBeEmptyDOMElement();
	});
});
