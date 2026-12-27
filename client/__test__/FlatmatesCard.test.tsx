import FlatmatesCard from "@/app/components/customsComponents/home/FlatmatesCard";
import type { FlatmateType } from "@/types/FlatType";
import { act, fireEvent, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { renderWithIntl } from "./helpers/render";
import { plainSpaces } from "./helpers/spaces";
import "./helpers/resizeObserver";

const sam: FlatmateType = { id: 7, username: "sam", avatar: "avatar3" };
const lou: FlatmateType = {
	id: 8,
	username: "lou",
	avatar: "avatar5",
	pronouns: "iel",
	gender: "non-binaire",
	diet: "vegetarian",
	allergens: ["peanuts", "milk"],
	status: "away",
	away_until: "2099-01-03",
};
const max: FlatmateType = { id: 9, username: "max", status: "do_not_disturb" };

const trigger = (name: RegExp) => screen.getByRole("button", { name });
const popover = () => screen.getByRole("dialog");

describe("FlatmatesCard", () => {
	beforeEach(() => jest.useFakeTimers());
	afterEach(() => jest.useRealTimers());

	it("names every flatmate", () => {
		renderWithIntl(<FlatmatesCard flatmates={[sam, lou, max]} />);

		expect(trigger(/sam/)).toBeVisible();
		expect(trigger(/lou/)).toBeVisible();
		expect(trigger(/max/)).toBeVisible();
		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
	});

	it("shows the avatar each flatmate chose, and a default one", () => {
		renderWithIntl(<FlatmatesCard flatmates={[sam, lou, max]} />);
		const src = (name: string) =>
			decodeURIComponent(
				screen.getByAltText(`Avatar de ${name}`).getAttribute("src") ?? "",
			);

		expect(src("sam")).toContain("/images/avatar3.jpg");
		expect(src("lou")).toContain("/images/avatar5.jpg");
		// No avatar in the data: the default picture.
		expect(src("max")).toContain("/images/avatar3.jpg");
	});

	it("shows the avatar and the food allergies in the popover", () => {
		renderWithIntl(<FlatmatesCard flatmates={[sam, lou]} />);

		fireEvent.click(trigger(/lou/));

		expect(
			decodeURIComponent(
				within(popover()).getByAltText("Avatar de lou").getAttribute("src") ??
					"",
			),
		).toContain("/images/avatar5.jpg");
		const allergies = within(popover()).getByRole("list", {
			name: "Allergies alimentaires",
		});
		expect(
			within(allergies)
				.getAllByRole("listitem")
				.map((item) => item.textContent),
		).toEqual(["Arachides", "Lait"]);
	});

	it("says nothing about allergies when the flatmate gives none", () => {
		renderWithIntl(<FlatmatesCard flatmates={[max]} />);

		fireEvent.click(trigger(/max/));

		expect(popover()).not.toHaveTextContent("Allergies alimentaires");
	});

	it("says when there is no flatmate", () => {
		renderWithIntl(<FlatmatesCard flatmates={[]} />);

		expect(screen.getByText("Aucun colocataire trouvé.")).toBeVisible();
	});

	it("shows a badge next to a flatmate who is away or not to disturb", () => {
		renderWithIntl(<FlatmatesCard flatmates={[sam, lou, max]} />);

		expect(within(trigger(/lou/)).getByText("Absence")).toBeVisible();
		expect(within(trigger(/max/)).getByText("Ne pas déranger")).toBeVisible();
		expect(trigger(/sam/)).toHaveTextContent(/^sam$/);
	});

	it("opens the popover on hover and closes it when the mouse leaves", () => {
		renderWithIntl(<FlatmatesCard flatmates={[sam, lou]} />);

		fireEvent.mouseEnter(trigger(/lou/));

		expect(popover()).toHaveAccessibleName("Profil de lou");
		const content = plainSpaces(popover().textContent ?? "");
		expect(content).toContain("Pronoms : iel");
		expect(content).toContain("Genre : non-binaire");
		expect(content).toContain("Régime végétarien");
		expect(content).toContain("Absence jusqu’au 03/01/2099");

		fireEvent.mouseLeave(trigger(/lou/));
		act(() => jest.runAllTimers());

		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
	});

	it("stays open while the mouse goes from the name to the popover", () => {
		renderWithIntl(<FlatmatesCard flatmates={[lou]} />);

		fireEvent.mouseEnter(trigger(/lou/));
		fireEvent.mouseLeave(trigger(/lou/));
		fireEvent.mouseEnter(popover());
		act(() => jest.runAllTimers());

		expect(popover()).toBeVisible();
	});

	it("opens the popover on keyboard focus and closes it on blur", () => {
		renderWithIntl(<FlatmatesCard flatmates={[lou]} />);

		act(() => trigger(/lou/).focus());

		expect(popover()).toBeVisible();
		// A preview: the focus stays on the name.
		expect(trigger(/lou/)).toHaveFocus();

		act(() => trigger(/lou/).blur());
		act(() => jest.runAllTimers());

		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
	});

	it("opens on a tap, takes the focus and stays open", () => {
		renderWithIntl(<FlatmatesCard flatmates={[lou]} />);

		fireEvent.click(trigger(/lou/));
		act(() => jest.runAllTimers());

		expect(popover()).toBeVisible();
		expect(popover()).toContainElement(document.activeElement as HTMLElement);
	});

	it("keeps a previewed popover open on a click", () => {
		renderWithIntl(<FlatmatesCard flatmates={[lou]} />);

		fireEvent.mouseEnter(trigger(/lou/));
		fireEvent.click(trigger(/lou/));
		fireEvent.mouseLeave(trigger(/lou/));
		act(() => jest.runAllTimers());

		expect(popover()).toBeVisible();
		expect(popover()).toHaveFocus();
	});

	it("closes with Escape and gives the focus back without reopening", () => {
		renderWithIntl(<FlatmatesCard flatmates={[lou]} />);
		fireEvent.click(trigger(/lou/));
		act(() => jest.runAllTimers());

		fireEvent.keyDown(document.activeElement as HTMLElement, {
			key: "Escape",
		});
		act(() => jest.runAllTimers());

		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
		expect(trigger(/lou/)).toHaveFocus();
	});

	it("links to the profile of the flatmate", () => {
		renderWithIntl(<FlatmatesCard flatmates={[lou]} />);

		fireEvent.click(trigger(/lou/));

		expect(
			within(popover()).getByRole("link", { name: "Voir le profil" }),
		).toHaveAttribute("href", "/flatmate/8");
	});

	it("says when a flatmate shares nothing", () => {
		renderWithIntl(<FlatmatesCard flatmates={[sam]} />);

		fireEvent.click(trigger(/sam/));

		expect(
			within(popover()).getByText("Aucune information pour le moment."),
		).toBeVisible();
		expect(popover()).not.toHaveTextContent("Pronoms");
	});

	it("is in English too", () => {
		renderWithIntl(<FlatmatesCard flatmates={[lou]} />, { locale: "en" });

		fireEvent.click(trigger(/lou/));

		expect(popover()).toHaveAccessibleName("lou’s profile");
		expect(popover()).toHaveTextContent("Pronouns: iel");
		expect(popover()).toHaveTextContent("Vegetarian diet");
		expect(
			within(popover()).getByRole("list", { name: "Food allergies" }),
		).toHaveTextContent("PeanutsMilk");
		expect(popover()).toHaveTextContent("Away until 03/01/2099");
	});
});
