import { cn } from "@/app/lib/utils";
import type React from "react";

// `page` for most pages, `wide` for two columns side by side, `text` for what is
// read (a line that is too long is hard to follow), `form` for one short form.
const widths = {
	page: "max-w-4xl",
	wide: "max-w-5xl",
	text: "max-w-2xl",
	form: "max-w-[350px]",
};

type PageContainerProps = {
	width?: keyof typeof widths;
	children: React.ReactNode;
};

// The frame of a page: its width, centred, and the space between its parts.
// The space around it is the one of `<main>` (AppShell).
const PageContainer = ({ width = "page", children }: PageContainerProps) => (
	<div
		className={cn("mx-auto flex w-full flex-col gap-4 md:gap-6", widths[width])}
	>
		{children}
	</div>
);

export default PageContainer;
