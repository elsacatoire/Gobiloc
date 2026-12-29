import AuthContext from "@/context/AuthContext";
import type { DecodedToken } from "@/types/TokenType";
import type { useAuth } from "@/utils/auth/useAuth";
import type { ReactNode } from "react";
import { aSessionUser } from "../fixtures/user";

// The mock of `useAuth`. A test file that renders a component which reads the
// session writes this line (Jest hoists it above the imports, so the factory
// asks for this module itself):
//
//   jest.mock("@/utils/auth/useAuth", () =>
//     jest.requireActual("./helpers/auth").useAuthModule,
//   );
//
// The component then sees a visitor, until the test calls `logIn()`.

type Auth = ReturnType<typeof useAuth>;

// What changes the session: a test checks the calls.
export const authActions = {
	login: jest.fn(),
	logoutUser: jest.fn(),
	updateUser: jest.fn(),
	refreshUserData: jest.fn(),
};

const visitor: Auth = {
	user: null,
	isAuthenticated: false,
	isReady: true,
	...authActions,
};

const useAuthMock = jest.fn((): Auth => visitor);
export const useAuthModule = { useAuth: useAuthMock };

// From now on `useAuth` answers a logged-in user: jane (fixtures/user.ts),
// changed by `user`. `auth` changes the rest (`isReady`).
export const logIn = (
	user: Partial<DecodedToken> = {},
	auth: Partial<Auth> = {},
) => {
	useAuthMock.mockReturnValue({
		...visitor,
		user: aSessionUser(user),
		isAuthenticated: true,
		...auth,
	});
};

// From now on `useAuth` answers a visitor.
export const logOut = (auth: Partial<Auth> = {}) => {
	useAuthMock.mockReturnValue({ ...visitor, ...auth });
};

// For a test that keeps the real `useAuth`: gives the components inside a
// logged-in user through the context.
export const LoggedIn = ({
	user = {},
	children,
}: {
	user?: Partial<DecodedToken>;
	children: ReactNode;
}) => (
	<AuthContext.Provider
		value={{ ...authActions, isReady: true, user: aSessionUser(user) }}
	>
		{children}
	</AuthContext.Provider>
);
