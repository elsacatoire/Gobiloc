import { cn } from "@/app/lib/utils";
import type React from "react";

type PageTitleProps = React.ComponentProps<"h1"> & {
	// For a page whose name is already on the screen, in the header or in the
	// menu: the title is there for a screen reader only.
	hidden?: boolean;
};

// The title of a page, its only `<h1>`. `className` is for its place.
const PageTitle = ({ hidden = false, className, ...props }: PageTitleProps) => (
	<h1
		className={cn(
			hidden ? "sr-only" : "text-2xl font-bold md:text-3xl",
			className,
		)}
		{...props}
	/>
);

export default PageTitle;
