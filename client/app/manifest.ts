import type { MetadataRoute } from "next";

// What a phone or a computer reads to install Gobiloc as an app
// (docs/design/installable-app.md). An installed app keeps the address it was
// installed from: `id` and `start_url` do not change.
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
		// The same drawing: its margin is wide enough for Android to cut it in a
		// circle.
		{
			src: "/icons/icon-512.png",
			sizes: "512x512",
			type: "image/png",
			purpose: "maskable",
		},
	],
});

export default manifest;
