import withAuth from "@/utils/auth/withAuth";
import { screen } from "@testing-library/react";
import { logIn, logOut } from "./helpers/auth";
import { router } from "./helpers/navigation";
import { renderWithIntl } from "./helpers/render";

jest.mock(
	"next/navigation",
	() => jest.requireActual("./helpers/navigation").nextNavigation,
);
jest.mock(
	"@/utils/auth/useAuth",
	() => jest.requireActual("./helpers/auth").useAuthModule,
);

const { push } = router;
const Guarded = withAuth(() => <p>Page privée</p>);

describe("withAuth", () => {
	it("shows the page to a logged-in user", () => {
		logIn();

		renderWithIntl(<Guarded />);

		expect(screen.getByText("Page privée")).toBeInTheDocument();
		expect(push).not.toHaveBeenCalled();
	});

	it("sends a visitor to the login page", () => {
		logOut();

		renderWithIntl(<Guarded />);

		expect(screen.queryByText("Page privée")).not.toBeInTheDocument();
		expect(push).toHaveBeenCalledWith("/login");
	});

	it("waits for the stored session before deciding", () => {
		logOut({ isReady: false });

		const { container } = renderWithIntl(<Guarded />);

		expect(container).toBeEmptyDOMElement();
		expect(push).not.toHaveBeenCalled();
	});
});
