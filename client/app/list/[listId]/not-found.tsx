"use client";

import PageTitle from "@/app/components/common/PageTitle";
import { useTranslations } from "next-intl";

const NotFound = () => {
	const t = useTranslations("lists");
	return <PageTitle>{t("notFound.title")}</PageTitle>;
};

export default NotFound;
