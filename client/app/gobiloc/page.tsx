"use client";

import PageContainer from "@/app/components/common/PageContainer";
import PageTitle from "@/app/components/common/PageTitle";
import SectionTitle from "@/app/components/common/SectionTitle";
import ContactLink from "@/app/components/links/ContactLink";
import RegisterLink from "@/app/components/links/RegisterLink";
import UseGobilocLink from "@/app/components/links/UseGobilocLink";
import UsefulLinks from "@/app/components/links/UsefulLinks";
import { useTranslations } from "next-intl";
import React from "react";

const PresentationPage = () => {
	const t = useTranslations("about.presentation");

	return (
		<>
			<PageContainer width="text">
				<PageTitle className="text-center">{t("title")}</PageTitle>

				<section className="flex flex-col gap-4">
					<SectionTitle>{t("what.title")}</SectionTitle>
					<p>{t("what.p1")}</p>
					<p>{t("what.p2")}</p>
				</section>

				<section className="flex flex-col gap-4">
					<SectionTitle>{t("features.title")}</SectionTitle>
					<ul className="list-disc list-inside">
						<li>{t("features.item1")}</li>
						<li>{t("features.item2")}</li>
						<li>{t("features.item3")}</li>
						<li>{t("features.item4")}</li>
					</ul>
				</section>

				<section className="flex flex-col gap-4">
					<SectionTitle>{t("upcoming.title")}</SectionTitle>
					<ul className="list-disc list-inside">
						<li>{t("upcoming.item1")}</li>
						<li>{t("upcoming.item2")}</li>
						<li>{t("upcoming.item3")}</li>
					</ul>
					<p>{t("upcoming.p1")}</p>
				</section>

				<RegisterLink />
				<UsefulLinks />
				<UseGobilocLink />
				<ContactLink />
			</PageContainer>
		</>
	);
};

export default PresentationPage;
