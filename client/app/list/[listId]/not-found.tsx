"use client";

import PageTitle from "@/app/components/common/PageTitle";
import { useTranslations } from "next-intl";

export default function NotFound() {
	const t = useTranslations("lists");
	return <PageTitle>{t("notFound.title")}</PageTitle>;
}
