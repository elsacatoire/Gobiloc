import FlatNewsCard from "@/app/components/home/FlatNewsCard";
import RegisterLink from "@/app/components/links/RegisterLink";
import UseGobilocLink from "@/app/components/links/UseGobilocLink";
import LandingPage from "@/app/login/page";
import { screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { aChecklist } from "./fixtures/checklist";
import { renderWithIntl } from "./helpers/render";

jest.mock(
	"next/navigation",
	() => jest.requireActual("./helpers/navigation").nextNavigation,
);
jest.mock(
	"@/utils/auth/useAuth",
	() => jest.requireActual("./helpers/auth").useAuthModule,
);

describe("what opens a page and looks like a button", () => {
	it.each<[string, ReactElement, string]>([
		["the landing page", <LandingPage key="1" />, "/register"],
		["the invitation to register", <RegisterLink key="2" />, "/register"],
		["the invitation to log in", <UseGobilocLink key="3" />, "/login"],
		[
			"the news of the flat",
			<FlatNewsCard
				key="4"
				checklists={[aChecklist({ id: 7 })]}
				isLoading={false}
				error={null}
			/>,
			"/list/7",
		],
	])("is one link in %s, with no button inside", (_, page, href) => {
		const { container } = renderWithIntl(page);

		expect(screen.getAllByRole("link")[0]).toHaveAttribute("href", href);
		expect(container.querySelector("a button, button a")).toBeNull();
	});
});
