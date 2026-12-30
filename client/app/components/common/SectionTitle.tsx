import { cn } from "@/app/lib/utils";
import type React from "react";

// The title of a part of a page, or of a card: an `<h2>`. `className` is for its
// place.
const SectionTitle = ({ className, ...props }: React.ComponentProps<"h2">) => (
	<h2
		className={cn("text-lg font-semibold md:text-xl", className)}
		{...props}
	/>
);

export default SectionTitle;
