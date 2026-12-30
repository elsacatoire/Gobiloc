import { AppShell } from "@/app/components/layout/AppShell";
import { screen } from "@testing-library/react";
import { route } from "./helpers/navigation";
import { renderWithIntl } from "./helpers/render";

jest.mock(
	"next/navigation",
	() => jest.requireActual("./helpers/navigation").nextNavigation,
);
jest.mock(
	"@/utils/auth/useAuth",
	() => jest.requireActual("./helpers/auth").useAuthModule,
);

// The name of the page in the mobile header, shown under `md`.
const mobileTitle = (path: string, locale: "fr" | "en" = "fr") => {
	route.pathname = path;
	const { unmount } = renderWithIntl(
		<AppShell>
			<p>page</p>
		</AppShell>,
		{ locale },
	);
	const header = screen
		.getAllByRole("banner")
		.find((banner) => banner.className.includes("md:hidden"));
	const title = header?.textContent;
	unmount();
	return title;
};

describe("AppShell", () => {
	it("gives each page its title in the mobile header", () => {
		expect(mobileTitle("/")).toBe("Gobiloc");
		expect(mobileTitle("/profile")).toBe("Profil");
		expect(mobileTitle("/list/12")).toBe("Listes");
		expect(mobileTitle("/expense")).toBe("Budget");
		expect(mobileTitle("/documents")).toBe("Documents");
	});

	it("names the page of a flatmate", () => {
		expect(mobileTitle("/flatmate/8")).toBe("Colocataire");
		expect(mobileTitle("/flatmate/8", "en")).toBe("Flatmate");
	});

	it("leaves the title of the page to the page", () => {
		route.pathname = "/list";
		renderWithIntl(
			<AppShell>
				<p>page</p>
			</AppShell>,
		);

		expect(screen.queryByRole("heading")).not.toBeInTheDocument();
	});

	it("says which link of the menus is the page now open", () => {
		route.pathname = "/gobiloc/contact";
		renderWithIntl(
			<AppShell>
				<p>page</p>
			</AppShell>,
		);

		expect(
			screen
				.getAllByRole("link", { current: "page" })
				.map((link) => link.textContent),
		).toEqual(["Contact"]);
	});
});
