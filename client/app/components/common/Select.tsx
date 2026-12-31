import { cn } from "@/app/lib/utils";
import type React from "react";

// The select of the browser: a phone opens its own picker, the keyboard just works.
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
