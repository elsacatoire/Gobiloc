import coreWebVitals from "eslint-config-next/core-web-vitals";

const sources = "{api,app,context,utils}/**/*.{ts,tsx}";

// A file can move without breaking what it imports.
const fromTheRoot = {
	group: ["../*"],
	message: "Import it from the root, with @/.",
};
const axiosClients = {
	name: "@/utils/api",
	message: "Call the API with a function of api/services/.",
};
const axios = {
	name: "axios",
	allowImportNames: ["isAxiosError"],
	message: "Use a client of utils/api.ts, which adds the token.",
};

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
		files: [sources],
		rules: {
			"no-restricted-imports": [
				"error",
				{ paths: [axiosClients, axios], patterns: [fromTheRoot] },
			],
			"no-restricted-globals": [
				"error",
				{
					globals: [
						{
							name: "fetch",
							message: "Call the API with a function of api/services/.",
						},
					],
					checkGlobalObject: true,
				},
			],
		},
	},
	// The next two replace the options above for their files, they do not add to them.
	{
		files: ["api/services/**/*.ts"],
		rules: {
			"no-restricted-imports": [
				"error",
				{ paths: [axios], patterns: [fromTheRoot] },
			],
		},
	},
	{
		files: ["utils/api.ts"],
		rules: {
			"no-restricted-imports": ["error", { patterns: [fromTheRoot] }],
		},
	},
];

export default config;
