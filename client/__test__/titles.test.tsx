import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import PageTitle from "@/app/components/common/PageTitle";
import { screen } from "@testing-library/react";
import { renderWithIntl } from "./helpers/render";

const app = join(__dirname, "../app");
const files = readdirSync(app, { recursive: true, encoding: "utf8" })
	.filter((file) => file.endsWith(".tsx"))
	.map((file) => ({
		file: relative(app, join(app, file)),
		code: readFileSync(join(app, file), "utf8"),
	}));

const filesWith = (tag: string) =>
	files
		.filter(({ file }) => !file.startsWith(join("components", "ui")))
		.filter(({ code }) => new RegExp(`<${tag}[\\s>]`).test(code))
		.map(({ file }) => file);

describe("Titles", () => {
	it("come from the two shared components", () => {
		expect(filesWith("h1")).toEqual([
			join("components", "common", "PageTitle.tsx"),
		]);
		expect(filesWith("h2")).toEqual([
			join("components", "common", "SectionTitle.tsx"),
		]);
	});

	it("are there for a screen reader when the page does not show its name", () => {
		renderWithIntl(<PageTitle hiddenOnPhone>Listes</PageTitle>);

		expect(
			screen.getByRole("heading", { level: 1, name: "Listes" }),
		).toHaveClass("sr-only");
	});
});
