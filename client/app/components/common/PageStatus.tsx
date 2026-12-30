"use client";

import { handleError } from "@/api/handleError";
import type { ErrorKey } from "@/i18n/errors";
import { useTranslations } from "next-intl";
import ErrorText from "./ErrorText";

type PageStatusProps = {
	isLoading?: boolean;
	// What a query failed with, or the key of a message.
	error?: Error | ErrorKey | null;
};

const PageStatus = ({ isLoading = false, error = null }: PageStatusProps) => {
	const tCommon = useTranslations("common");
	const tErrors = useTranslations("errors");
	if (isLoading) {
		return <p>{tCommon("loading")}</p>;
	}
	if (error) {
		const key = error instanceof Error ? handleError(error) : error;
		return (
			<ErrorText>
				{tCommon("errorMessage", { message: tErrors(key) })}
			</ErrorText>
		);
	}
	return null;
};

export default PageStatus;
