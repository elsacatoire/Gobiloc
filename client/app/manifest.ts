import type { MetadataRoute } from "next";

// An installed app keeps the address it was installed from: `id` and `start_url` never
// change (docs/design/installable-app.md).
const manifest = (): MetadataRoute.Manifest => ({
	id: "/",
	name: "Gobiloc",
	short_name: "Gobiloc",
	start_url: "/",
	scope: "/",
	display: "standalone",
	background_color: "#ffffff",
	theme_color: "#fbbf24",
	icons: [
		{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
		{ src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
		// The margin of the drawing is wide enough for the circle Android cuts.
		{
			src: "/icons/icon-512.png",
			sizes: "512x512",
			type: "image/png",
			purpose: "maskable",
		},
	],
});

export default manifest;
