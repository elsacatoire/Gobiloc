/**
 * @jest-environment node
 */
import fs from "node:fs";
import path from "node:path";

type Rgb = [number, number, number];

const read = (file: string) =>
	fs.readFileSync(path.join(__dirname, "..", file), "utf8");

type Tokens = Record<string, string>;

// The tokens of a theme: the `--name: h s% l%` lines of its block.
const readTokens = (selector: string): Tokens => {
	const css = read("app/globals.css");
	const start = css.indexOf(`${selector} {`);
	if (start === -1) {
		throw new Error(`No ${selector} block in globals.css`);
	}
	const block = css.slice(start, css.indexOf("}", start));
	const tokens: Tokens = {};
	for (const [, name, value] of block.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
		tokens[name] = value.trim();
	}
	return tokens;
};

const light = readTokens(":root,\n\t.light");
const dark = readTokens("\n\t.dark");

const hslToRgb = (value: string): Rgb => {
	const channels = /^([\d.]+) ([\d.]+)% ([\d.]+)%$/.exec(value);
	if (!channels) {
		throw new Error(`Not space-separated HSL channels: "${value}"`);
	}
	const h = Number(channels[1]);
	const s = Number(channels[2]) / 100;
	const l = Number(channels[3]) / 100;
	const a = s * Math.min(l, 1 - l);
	const channel = (n: number) => {
		const k = (n + h / 30) % 12;
		return (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255;
	};
	return [channel(0), channel(8), channel(4)];
};

const over = (top: Rgb, alpha: number, under: Rgb): Rgb =>
	top.map((c, i) => c * alpha + under[i] * (1 - alpha)) as Rgb;

const luminance = (rgb: Rgb) => {
	const [r, g, b] = rgb.map((c) => {
		const v = c / 255;
		return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: Rgb, b: Rgb) => {
	const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
	return (light + 0.05) / (dark + 0.05);
};

describe("the tokens", () => {
	it("all have a value in the dark theme, but the radius", () => {
		const { radius, ...colours } = light;

		expect(radius).toBeDefined();
		expect(Object.keys(dark).sort()).toEqual(Object.keys(colours).sort());
	});

	// The header is yellow in both themes, and keeps the light tokens.
	it("have the same brand in both themes", () => {
		for (const name of ["brand", "brand-soft", "brand-foreground"]) {
			expect(dark[name]).toBe(light[name]);
		}
	});

	it("keep the ring of the open profile at 3:1 or more on the header", () => {
		for (const side of ["brand-soft", "brand"]) {
			expect(
				contrast(hslToRgb(light.primary), hslToRgb(light[side])),
			).toBeGreaterThanOrEqual(3);
		}
	});

	it("are used by the button, which has no palette class", () => {
		const palette =
			/\b(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b|\b(?:bg|text|border|from|to)-(?:white|black)\b/;

		expect(read("app/components/ui/button.tsx")).not.toMatch(palette);
	});
});

describe.each([
	["light", light],
	["dark", dark],
])("the %s theme", (_theme, tokens) => {
	const color = (name: string): Rgb => {
		if (!(name in tokens)) {
			throw new Error(`No token --${name}`);
		}
		return hslToRgb(tokens[name]);
	};

	it("writes every colour as space-separated HSL channels", () => {
		for (const name of Object.keys(tokens).filter((key) => key !== "radius")) {
			expect(() => color(name)).not.toThrow();
		}
	});

	it.each(["background", "card", "popover"])(
		"shows a field, the focus and a checked box at 3:1 or more on %s",
		(surface) => {
			for (const edge of ["input", "ring", "primary"]) {
				expect(contrast(color(edge), color(surface))).toBeGreaterThanOrEqual(3);
			}
		},
	);

	it.each(["background", "card", "popover"])(
		"keeps every text at 4.5:1 or more on %s",
		(surface) => {
			for (const text of [
				"foreground",
				"hint",
				"muted-foreground",
				"primary",
				"destructive",
				"success",
				"info",
			]) {
				expect(contrast(color(text), color(surface))).toBeGreaterThanOrEqual(
					4.5,
				);
			}
		},
	);

	// The header goes from brand-soft to brand.
	it.each([
		["a text on a card", "card-foreground", color("card")],
		["a text on a popover", "popover-foreground", color("popover")],
		["a hint on a quiet surface", "hint", color("muted")],
		["an error on a quiet surface", "destructive", color("muted")],
		["the header, left", "brand-foreground", color("brand-soft")],
		["the header, right", "brand-foreground", color("brand")],
		["a dark menu", "inverse-foreground", color("inverse")],
		["the open page in a dark menu", "brand", color("inverse")],
		[
			"a second text on the card of a list",
			"hint",
			over(color("secondary"), 0.2, color("card")),
		],
	])("keeps %s at 4.5:1 or more", (_, text, background) => {
		expect(contrast(color(text), background)).toBeGreaterThanOrEqual(4.5);
	});

	// Text on background of each button variant of ui/button.tsx, at rest and on hover.
	it.each([
		["default", "primary-foreground", color("primary")],
		["default, hover", "primary-foreground", color("primary-hover")],
		["cta", "cta-foreground", color("cta")],
		["cta, hover", "cta-foreground", color("cta-hover")],
		[
			"destructive, left",
			"destructive-foreground",
			color("destructive-gradient-from"),
		],
		[
			"destructive, right",
			"destructive-foreground",
			color("destructive-gradient-to"),
		],
		["outline and ghost", "foreground", color("background")],
		["outline and ghost, hover", "accent-foreground", color("accent")],
		["secondary", "secondary-foreground", color("secondary")],
		[
			"secondary, hover",
			"secondary-foreground",
			over(color("secondary"), 0.8, color("card")),
		],
	])("keeps the %s button at 4.5:1 or more", (_, text, background) => {
		expect(contrast(color(text), background)).toBeGreaterThanOrEqual(4.5);
	});
});
