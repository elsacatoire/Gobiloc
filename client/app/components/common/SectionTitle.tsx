import { cn } from "@/app/lib/utils";
import type React from "react";

const SectionTitle = ({ className, ...props }: React.ComponentProps<"h2">) => (
	<h2
		className={cn("text-lg font-semibold md:text-xl", className)}
		{...props}
	/>
);

export default SectionTitle;
