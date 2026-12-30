"use client";

import SectionTitle from "@/app/components/common/SectionTitle";
import TextLink from "@/app/components/common/TextLink";
import { useTranslations } from "next-intl";
import React from "react";

const UsefulLinks = () => {
	const t = useTranslations("common.links.useful");

	return (
		<section className="flex flex-col gap-4">
			<SectionTitle>{t("title")}</SectionTitle>
			<p>{t("text")}</p>
			<div className="flex flex-wrap gap-2 justify-between">
				<TextLink href="/gobiloc/terms">{t("terms")}</TextLink>
				<TextLink href="/gobiloc/privacy">{t("privacy")}</TextLink>
			</div>
		</section>
	);
};

export default UsefulLinks;
