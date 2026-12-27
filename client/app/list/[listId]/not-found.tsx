"use client";

import { useTranslations } from "next-intl";

export default function NotFound() {
	const t = useTranslations("lists");
	return <h1>{t("notFound.title")}</h1>;
}
