import { cn } from "@/app/lib/utils";
import type React from "react";

type PageTitleProps = React.ComponentProps<"h1"> & {
	// The header of a phone already shows the name: there, for screen readers only.
	hiddenOnPhone?: boolean;
};

const PageTitle = ({
	hiddenOnPhone = false,
	className,
	...props
}: PageTitleProps) => (
	<h1
		className={cn(
			"text-2xl font-bold md:text-3xl",
			hiddenOnPhone && "sr-only md:not-sr-only",
			className,
		)}
		{...props}
	/>
);

export default PageTitle;
