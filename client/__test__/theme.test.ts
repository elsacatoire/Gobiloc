/**
 * @jest-environment node
 */
import fs from "node:fs";
import path from "node:path";

type Rgb = [number, number, number];

const read = (file: string) =>
	fs.readFileSync(path.join(__dirname, "..", file), "utf8");

// The tokens of the light theme: the `--name: h s% l%` lines of the :root block.
const lightTokens = (): Record<string, string> => {
	const block = /:root\s*{([^}]*)}/.exec(read("app/globals.css"))?.[1] ?? "";
	const tokens: Record<string, string> = {};
	for (const [, name, value] of block.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
		tokens[name] = value.trim();
	}
	return tokens;
};

const tokens = lightTokens();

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

const color = (name: string): Rgb => {
	if (!(name in tokens)) {
		throw new Error(`No token --${name} in :root`);
	}
	return hslToRgb(tokens[name]);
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

describe("theme tokens", () => {
	it("writes every colour of the light theme as space-separated HSL channels", () => {
		const colours = Object.entries(tokens).filter(
			([name]) => name !== "radius",
		);

		expect(colours.length).toBeGreaterThan(0);
		for (const [, value] of colours) {
			expect(() => hslToRgb(value)).not.toThrow();
		}
	});

	it("has the tokens of the brand", () => {
		for (const name of [
			"primary",
			"primary-hover",
			"brand",
			"brand-soft",
			"cta",
			"inverse",
			"destructive",
			"success",
			"hint",
			"info",
		]) {
			expect(tokens).toHaveProperty(name);
		}
		expect(tokens["popover-foreground"]).toBe(tokens.foreground);
	});

	it("gives fields a border at 3:1 or more", () => {
		expect(
			contrast(color("input"), color("background")),
		).toBeGreaterThanOrEqual(3);
	});

	it.each(["background", "muted"])(
		"keeps a hint and an error at 4.5:1 or more on %s",
		(surface) => {
			for (const text of ["hint", "destructive"]) {
				expect(contrast(color(text), color(surface))).toBeGreaterThanOrEqual(
					4.5,
				);
			}
		},
	);

	// The header goes from brand-soft to brand.
	it.each([
		["the header, left", "brand-foreground", color("brand-soft")],
		["the header, right", "brand-foreground", color("brand")],
		["a dark menu", "inverse-foreground", color("inverse")],
		["the open page in a dark menu", "brand", color("inverse")],
		["a success message", "success", color("background")],
		["a status message", "info", color("background")],
		[
			"a second text on the card of a list",
			"hint",
			over(color("secondary"), 0.2, color("background")),
		],
	])("keeps %s at 4.5:1 or more", (_, text, background) => {
		expect(contrast(color(text), background)).toBeGreaterThanOrEqual(4.5);
	});

	it("keeps the ring of the open profile at 3:1 or more on the header", () => {
		for (const side of ["brand-soft", "brand"]) {
			expect(contrast(color("primary"), color(side))).toBeGreaterThanOrEqual(3);
		}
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
			over(color("secondary"), 0.8, color("background")),
		],
		["link", "primary", color("background")],
	])("keeps the %s button at 4.5:1 or more", (_, text, background) => {
		expect(contrast(color(text), background)).toBeGreaterThanOrEqual(4.5);
	});

	it("writes no palette class in the button", () => {
		const palette =
			/\b(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b|\b(?:bg|text|border|from|to)-(?:white|black)\b/;

		expect(read("app/components/ui/button.tsx")).not.toMatch(palette);
	});
});
