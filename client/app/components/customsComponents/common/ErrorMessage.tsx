"use client";

import { cn } from "@/app/lib/utils";
import type { ErrorKey } from "@/i18n/errors";
import { useTranslations } from "next-intl";

type ErrorMessageProps = {
	// The key of the message, as `handleError` gives it. Null: nothing is shown.
	error: ErrorKey | null;
	// Where the line sits (width, alignment), not how it looks.
	className?: string;
};

// The error of a form or of an action, announced to screen readers. The one
// place that decides how such an error looks.
const ErrorMessage = ({ error, className }: ErrorMessageProps) => {
	const tErrors = useTranslations("errors");
	if (!error) {
		return null;
	}
	return (
		<p className={cn("text-red-500", className)} role="alert">
			{tErrors(error)}
		</p>
	);
};

export default ErrorMessage;
