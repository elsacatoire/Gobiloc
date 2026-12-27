import isAuth from "@/utils/auth/isAuth";
import { useAuth } from "@/utils/auth/useAuth";
import { screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { renderWithIntl } from "./helpers/render";

const push = jest.fn();

jest.mock("next/navigation", () => ({
	useRouter: () => ({ push }),
}));
jest.mock("@/utils/auth/useAuth", () => ({
	useAuth: jest.fn(),
}));

const useAuthMock = useAuth as jest.Mock;
const Guarded = isAuth(() => <p>Page privée</p>);

describe("isAuth", () => {
	it("shows the page to a logged-in user", () => {
		useAuthMock.mockReturnValue({ isReady: true, isAuthenticated: true });

		renderWithIntl(<Guarded />);

		expect(screen.getByText("Page privée")).toBeInTheDocument();
		expect(push).not.toHaveBeenCalled();
	});

	it("sends a visitor to the login page", () => {
		useAuthMock.mockReturnValue({ isReady: true, isAuthenticated: false });

		renderWithIntl(<Guarded />);

		expect(screen.queryByText("Page privée")).not.toBeInTheDocument();
		expect(push).toHaveBeenCalledWith("/login");
	});

	it("waits for the stored session before deciding", () => {
		useAuthMock.mockReturnValue({ isReady: false, isAuthenticated: false });

		const { container } = renderWithIntl(<Guarded />);

		expect(container).toBeEmptyDOMElement();
		expect(push).not.toHaveBeenCalled();
	});
});
