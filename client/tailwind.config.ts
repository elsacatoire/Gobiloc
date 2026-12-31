import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

const config = {
	content: ["./app/**/*.{ts,tsx}"],
	// Set on <html> from the cookie: not written in app/, so left out without this.
	safelist: ["light", "dark"],
	prefix: "",
	theme: {
		container: {
			center: true,
			padding: "2rem",
			screens: {
				"2xl": "1400px",
			},
		},
		extend: {
			colors: {
				border: "hsl(var(--border))",
				input: "hsl(var(--input))",
				ring: "hsl(var(--ring))",
				background: "hsl(var(--background))",
				foreground: "hsl(var(--foreground))",
				primary: {
					DEFAULT: "hsl(var(--primary))",
					hover: "hsl(var(--primary-hover))",
					foreground: "hsl(var(--primary-foreground))",
				},
				secondary: {
					DEFAULT: "hsl(var(--secondary))",
					foreground: "hsl(var(--secondary-foreground))",
				},
				brand: {
					DEFAULT: "hsl(var(--brand))",
					soft: "hsl(var(--brand-soft))",
					foreground: "hsl(var(--brand-foreground))",
					ring: "hsl(var(--brand-ring))",
				},
				cta: {
					DEFAULT: "hsl(var(--cta))",
					hover: "hsl(var(--cta-hover))",
					foreground: "hsl(var(--cta-foreground))",
				},
				inverse: {
					DEFAULT: "hsl(var(--inverse))",
					foreground: "hsl(var(--inverse-foreground))",
				},
				destructive: {
					DEFAULT: "hsl(var(--destructive))",
					foreground: "hsl(var(--destructive-foreground))",
					"gradient-from": "hsl(var(--destructive-gradient-from))",
					"gradient-to": "hsl(var(--destructive-gradient-to))",
				},
				success: "hsl(var(--success))",
				info: "hsl(var(--info))",
				hint: "hsl(var(--hint))",
				muted: {
					DEFAULT: "hsl(var(--muted))",
					foreground: "hsl(var(--muted-foreground))",
				},
				accent: {
					DEFAULT: "hsl(var(--accent))",
					foreground: "hsl(var(--accent-foreground))",
				},
				popover: {
					DEFAULT: "hsl(var(--popover))",
					foreground: "hsl(var(--popover-foreground))",
				},
				card: {
					DEFAULT: "hsl(var(--card))",
					foreground: "hsl(var(--card-foreground))",
				},
			},
			borderRadius: {
				lg: "var(--radius)",
				md: "calc(var(--radius) - 2px)",
				sm: "calc(var(--radius) - 4px)",
			},
		},
	},
	plugins: [tailwindcssAnimate],
} satisfies Config;

export default config;
