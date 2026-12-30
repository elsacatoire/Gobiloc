import { cn } from "@/app/lib/utils";
import type React from "react";

// A list to choose from, with the look of `Input`. It is the select of the
// browser: a phone opens its own picker, and the keyboard works by itself.
// `className` is for its width or its height, not for its colours.
const Select = ({ className, ...props }: React.ComponentProps<"select">) => (
	<select
		className={cn(
			"h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
			className,
		)}
		{...props}
	/>
);

export default Select;
