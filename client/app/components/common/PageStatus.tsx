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

// What a page, or a part of one, shows instead of its content while its data
// loads, or when the load failed. Nothing when there is nothing to say.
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
