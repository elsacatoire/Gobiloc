import { cn } from "@/app/lib/utils";
import type { ReactNode } from "react";

type ErrorTextProps = {
	// The translated text.
	children: ReactNode;
	// Where the text sits (width, alignment), not how it looks.
	className?: string;
};

// How every error looks, and how it is announced to screen readers. For the
// error of a form or an action, `ErrorMessage` also translates its key.
const ErrorText = ({ children, className }: ErrorTextProps) => (
	<p className={cn("text-destructive", className)} role="alert">
		{children}
	</p>
);

export default ErrorText;
