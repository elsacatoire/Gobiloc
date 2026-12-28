import MealNotes from "@/app/components/customsComponents/home/MealNotes";
import { screen, within } from "@testing-library/react";
import { aFlatmate } from "./fixtures/flat";
import { renderWithIntl } from "./helpers/render";
import { plainSpaces } from "./helpers/spaces";

const lines = (list: string) =>
	within(screen.getByRole("list", { name: list }))
		.getAllByRole("listitem")
		.map((item) => plainSpaces(item.textContent ?? ""));

describe("MealNotes", () => {
	it("puts together the diets and the allergies the flatmates share", () => {
		renderWithIntl(
			<MealNotes
				flatmates={[
					aFlatmate({ id: 1, username: "sam", diet: "vegan" }),
					aFlatmate({ id: 2, username: "lou", allergens: ["nuts", "milk"] }),
					aFlatmate({ id: 3, username: "kim", allergens: ["milk"] }),
				]}
			/>,
		);

		expect(lines("Régimes alimentaires")).toEqual(["Végane : sam"]);
		expect(lines("Allergies alimentaires")).toEqual([
			"Lait : lou et kim",
			expect.stringMatching(/: lou$/),
		]);
		// Something may be missing: the text never says that the rest is safe.
		expect(screen.getByText(/en cas de doute, demande/)).toBeVisible();
	});

	it("shows nothing when there is nothing to plan for", () => {
		const { container } = renderWithIntl(
			<MealNotes
				flatmates={[
					aFlatmate({ id: 1, diet: "omnivore" }),
					aFlatmate({ id: 2, allergens: [] }),
				]}
			/>,
		);

		expect(container).toBeEmptyDOMElement();
	});
});
