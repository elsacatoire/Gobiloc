import { AppShell } from "@/app/components/customsComponents/layout/AppShell";
import { screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import { renderWithIntl } from "./helpers/render";

let pathname = "/";
jest.mock("next/navigation", () => ({
	usePathname: () => pathname,
	useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }),
}));
jest.mock("@/utils/auth/useAuth", () => ({
	useAuth: () => ({ isAuthenticated: false, user: null }),
}));

// The title of the mobile header: the <h1> of the header shown under `md`.
const mobileTitle = (path: string, locale: "fr" | "en" = "fr") => {
	pathname = path;
	const { unmount } = renderWithIntl(
		<AppShell>
			<p>page</p>
		</AppShell>,
		{ locale },
	);
	const header = screen
		.getAllByRole("banner")
		.find((banner) => banner.className.includes("md:hidden"));
	const title = within(header as HTMLElement).getByRole("heading", {
		level: 1,
	}).textContent;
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
});
