import { cn } from "@/app/lib/utils";
import type React from "react";

// `quiet` for a state, `brand` for a word that must be seen.
const looks = {
	quiet: "bg-muted text-hint",
	brand: "bg-brand-soft text-brand-foreground",
};

type BadgeProps = React.ComponentProps<"span"> & {
	look?: keyof typeof looks;
};

// A word or two in a small rounded shape: a status, an allergy.
const Badge = ({ look = "quiet", className, ...props }: BadgeProps) => (
	<span
		className={cn(
			"inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-normal no-underline",
			looks[look],
			className,
		)}
		{...props}
	/>
);

export default Badge;
