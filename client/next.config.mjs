/** @type {import('next').NextConfig} */
const nextConfig = {
	// A self-contained server in .next/standalone, for the production image.
	output: "standalone",
	// React Compiler: components and hooks are memoized at build time, so the
	// code holds no useMemo, useCallback or React.memo.
	reactCompiler: true,
	// The budget page was at /expense until December 2026.
	redirects: async () => [
		{ source: "/expense", destination: "/budget", permanent: true },
	],
};

export default nextConfig;
