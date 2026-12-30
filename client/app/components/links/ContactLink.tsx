"use client";

import SectionTitle from "@/app/components/common/SectionTitle";
import TextLink from "@/app/components/common/TextLink";
import { useTranslations } from "next-intl";
import React from "react";

const ContactLink = () => {
	const t = useTranslations("common.links.contact");

	return (
		<section className="flex flex-col gap-4">
			<SectionTitle>{t("title")}</SectionTitle>
			<p>
				{t.rich("text", {
					email: "contact@gobiloc.com",
					link: (chunks) => (
						<TextLink href="mailto:contact@gobiloc.com">{chunks}</TextLink>
					),
				})}
			</p>
		</section>
	);
};

export default ContactLink;
