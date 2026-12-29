import { readFileSync } from "node:fs";
import path from "node:path";
import InstallHelp from "@/app/components/customsComponents/settings/InstallHelp";
import manifest from "@/app/manifest";
import { screen } from "@testing-library/react";
import { renderWithIntl } from "./helpers/render";
import { plainSpaces } from "./helpers/spaces";

// The width and the height of a PNG, read from its header.
const pngSize = (file: string) => {
	const png = readFileSync(path.join(__dirname, "..", file));
	return `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
};

describe("the manifest", () => {
	const icons = manifest().icons ?? [];

	it.each(icons)("has an icon of the size it says: $src", (icon) => {
		expect(pngSize(`public${icon.src}`)).toBe(icon.sizes);
	});

	it("has the icons a browser asks for to install the app", () => {
		expect(icons.map((icon) => [icon.sizes, icon.purpose])).toEqual([
			["192x192", undefined],
			["512x512", undefined],
			["512x512", "maskable"],
		]);
	});

	it("has an icon for the iPhone", () => {
		expect(pngSize("app/apple-icon.png")).toBe("180x180");
	});
});

describe("InstallHelp", () => {
	it("explains it for each kind of device", () => {
		renderWithIntl(<InstallHelp />);

		expect(
			screen
				.getAllByRole("listitem")
				.map((item) => plainSpaces(item.textContent ?? "").split(" :")[0]),
		).toEqual(["iPhone et iPad", "Android", "Ordinateur"]);
	});

	it("explains it in English", () => {
		renderWithIntl(<InstallHelp />, { locale: "en" });

		expect(screen.getByText(/then “Add to Home Screen”/)).toBeVisible();
	});
});
