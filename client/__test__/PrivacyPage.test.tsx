import PrivacyPage from "@/app/gobiloc/privacy/page";
import { LOCALE_COOKIE, WRITING_COOKIE, locales } from "@/i18n/config";
import { THEME_COOKIE } from "@/utils/theme";
import { screen } from "@testing-library/react";
import { renderWithIntl } from "./helpers/render";

// The privacy policy lists what the app keeps in the browser
// (docs/design/browser-storage.md): a cookie that is renamed or added must be
// renamed or added in the text too.
describe.each(locales)("privacy policy in %s", (locale) => {
	it("names each cookie the app writes", () => {
		renderWithIntl(<PrivacyPage />, { locale });

		const items = screen
			.getAllByRole("listitem")
			.map((item) => item.textContent);

		expect(items).toHaveLength(5);
		expect(items[0]).toContain(LOCALE_COOKIE);
		expect(items[1]).toContain(WRITING_COOKIE);
		expect(items[2]).toContain(THEME_COOKIE);
	});
});
