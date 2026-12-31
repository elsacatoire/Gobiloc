"use client";

import type { ErrorKey } from "@/i18n/errors";
import { useTranslations } from "next-intl";
import ErrorText from "./ErrorText";

type ErrorMessageProps = {
	error: ErrorKey | null;
	// Where the line sits (width, alignment), not how it looks.
	className?: string;
};

const ErrorMessage = ({ error, className }: ErrorMessageProps) => {
	const tErrors = useTranslations("errors");
	if (!error) {
		return null;
	}
	return <ErrorText className={className}>{tErrors(error)}</ErrorText>;
};

export default ErrorMessage;
