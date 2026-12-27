"use client";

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
						<a
							href="mailto:contact@gobiloc.com"
							className="text-teal-700 hover:underline ml-1 font-semibold"
						>
							{chunks}
						</a>
					),
				})}
			</p>
		</section>
	);
};

export default ContactLink;
