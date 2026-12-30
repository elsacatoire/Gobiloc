"use client";

import TextLink from "@/app/components/common/TextLink";
import { useTranslations } from "next-intl";

const GobilocDescriptionLink = () => {
	const t = useTranslations("common.links.about");

	return <TextLink href="/gobiloc">{t("label")}</TextLink>;
};

export default GobilocDescriptionLink;
