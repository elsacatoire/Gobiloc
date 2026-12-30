"use client";

import TextLink from "@/app/components/common/TextLink";
import { useTranslations } from "next-intl";
import React from "react";

const ContactLink = () => {
	const t = useTranslations("common.links.contact");

	return (
		<section className="flex flex-col gap-4 md:gap-8">
			<h2 className="text-lg md:text-2xl font-semibold">{t("title")}</h2>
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
