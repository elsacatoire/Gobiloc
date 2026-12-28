// The mock of `next/navigation`. A test file that renders a component which
// reads the router or the route writes this line (Jest hoists it above the
// imports, so the factory asks for this module itself):
//
//   jest.mock("next/navigation", () =>
//     jest.requireActual("./helpers/navigation").nextNavigation,
//   );
//
// It then imports `router` to check the navigations, and `route` to say
// where the component is.

// The router every component gets. `clearMocks` empties the calls between
// two tests.
export const router = { push: jest.fn(), refresh: jest.fn() };

// The path and the parameters of the page; a test changes them before it
// renders.
export const route: { pathname: string; params: Record<string, string> } = {
	pathname: "/",
	params: {},
};

export const nextNavigation = {
	useRouter: () => router,
	usePathname: () => route.pathname,
	useParams: () => route.params,
};
