"use client";

import type { ErrorKey } from "@/i18n/errors";
import { useTranslations } from "next-intl";
import ErrorText from "./ErrorText";

type ErrorMessageProps = {
	// The key of the message, as `handleError` gives it. Null: nothing is shown.
	error: ErrorKey | null;
	// Where the line sits (width, alignment), not how it looks.
	className?: string;
};

// The error of a form or of an action, from its key.
const ErrorMessage = ({ error, className }: ErrorMessageProps) => {
	const tErrors = useTranslations("errors");
	if (!error) {
		return null;
	}
	return <ErrorText className={className}>{tErrors(error)}</ErrorText>;
};

export default ErrorMessage;
