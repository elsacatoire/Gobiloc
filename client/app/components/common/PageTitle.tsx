import { cn } from "@/app/lib/utils";
import type React from "react";

type PageTitleProps = React.ComponentProps<"h1"> & {
	// When the name of the page is already in the header: for screen readers only.
	hidden?: boolean;
};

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
