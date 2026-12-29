import coreWebVitals from "eslint-config-next/core-web-vitals";

const config = [
	{
		ignores: [".next/**", "coverage/**", "node_modules/**", "next-env.d.ts"],
	},
	...coreWebVitals,
	{
		rules: {
			// A component written in a way the React Compiler does not support yet
			// (`finally`, a condition inside a `try`) is not memoized: say so.
			"react-hooks/todo": "error",
		},
	},
	{
		// A file can move without breaking what it imports.
		files: ["{api,app,context,utils}/**/*.{ts,tsx}"],
		rules: {
			"no-restricted-imports": [
				"error",
				{
					patterns: [
						{ group: ["../*"], message: "Import it from the root, with @/." },
					],
				},
			],
		},
	},
];

export default config;
