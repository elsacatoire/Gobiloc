"use client";

import { useTranslations } from "next-intl";
import React from "react";
import ContactLink from "../components/customsComponents/links/ContactLink";
import RegisterLink from "../components/customsComponents/links/RegisterLink";
import UseGobilocLink from "../components/customsComponents/links/UseGobilocLink";
import UsefulLinks from "../components/customsComponents/links/UsefulLinks";

const PresentationPage = () => {
	const t = useTranslations("about.presentation");

	return (
		<>
			<div className="flex flex-col gap-8 md:gap-14 container mx-auto p-4 max-w-2xl">
				<h1 className="text-2xl md:text-4xl font-bold text-center">
					{t("title")}
				</h1>

				<section className="flex flex-col gap-4 md:gap-8">
					<h2 className="text-lg md:text-2xl font-semibold">
						{t("what.title")}
					</h2>
					<p>{t("what.p1")}</p>
					<p>{t("what.p2")}</p>
				</section>

				<section className="flex flex-col gap-4 md:gap-8">
					<h2 className="text-lg md:text-2xl font-semibold">
						{t("features.title")}
					</h2>
					<ul className="list-disc list-inside">
						<li>{t("features.item1")}</li>
						<li>{t("features.item2")}</li>
						<li>{t("features.item3")}</li>
						<li>{t("features.item4")}</li>
					</ul>
				</section>

				<section className="flex flex-col gap-4 md:gap-8">
					<h2 className="text-lg md:text-2xl font-semibold">
						{t("upcoming.title")}
					</h2>
					<ul className="list-disc list-inside">
						<li>{t("upcoming.item1")}</li>
						<li>{t("upcoming.item2")}</li>
						<li>{t("upcoming.item3")}</li>
					</ul>
					<p>{t("upcoming.p1")}</p>
				</section>

				<div className="flex flex-col gap-4 md:gap-8">
					<RegisterLink />
					<UsefulLinks />
					<UseGobilocLink />
					<ContactLink />
				</div>
			</div>
		</>
	);
};

export default PresentationPage;
