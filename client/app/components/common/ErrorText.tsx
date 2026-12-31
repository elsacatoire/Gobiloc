import { cn } from "@/app/lib/utils";
import type { ReactNode } from "react";

type ErrorTextProps = {
	children: ReactNode;
	// Where the text sits (width, alignment), not how it looks.
	className?: string;
};

// How every error looks, and how a screen reader announces it.
const ErrorText = ({ children, className }: ErrorTextProps) => (
	<p className={cn("text-destructive", className)} role="alert">
		{children}
	</p>
);

export default ErrorText;
