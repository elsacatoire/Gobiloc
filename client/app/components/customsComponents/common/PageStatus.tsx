"use client";

import type { ErrorKey } from "@/i18n/errors";
import { useTranslations } from "next-intl";

type PageStatusProps = {
	isLoading?: boolean;
	error?: ErrorKey | null;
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
		return (
			<p role="alert">{tCommon("errorMessage", { message: tErrors(error) })}</p>
		);
	}
	return null;
};

export default PageStatus;
