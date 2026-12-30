"use client";

import PageContainer from "@/app/components/common/PageContainer";
import PageTitle from "@/app/components/common/PageTitle";
import SectionTitle from "@/app/components/common/SectionTitle";
import { useTranslations } from "next-intl";
import React from "react";

const ConformityPage = () => {
	const t = useTranslations("legal.conformity");

	return (
		<>
			<PageContainer width="text">
				<PageTitle>{t("title")}</PageTitle>

				<section className="flex flex-col gap-2">
					<SectionTitle>{t("sections.rgesn.title")}</SectionTitle>
					<p>{t("sections.rgesn.p1")}</p>
					<ul className="list-disc list-inside">
						<li>{t("sections.rgesn.item1")}</li>
						<li>{t("sections.rgesn.item2")}</li>
						<li>{t("sections.rgesn.item3")}</li>
						<li>{t("sections.rgesn.item4")}</li>
						<li>{t("sections.rgesn.item5")}</li>
					</ul>
					<p>{t("sections.rgesn.p2")}</p>
				</section>

				<section className="flex flex-col gap-2">
					<SectionTitle>{t("sections.rgaa.title")}</SectionTitle>
					<p>{t("sections.rgaa.p1")}</p>
					<ul className="list-disc list-inside">
						<li>{t("sections.rgaa.item1")}</li>
						<li>{t("sections.rgaa.item2")}</li>
						<li>{t("sections.rgaa.item3")}</li>
						<li>{t("sections.rgaa.item4")}</li>
						<li>{t("sections.rgaa.item5")}</li>
						<li>{t("sections.rgaa.item6")}</li>
					</ul>
					<p>{t("sections.rgaa.p2")}</p>
				</section>

				<section className="flex flex-col gap-2">
					<SectionTitle>{t("sections.commitment.title")}</SectionTitle>
					<p>
						{t.rich("sections.commitment.p1", {
							strong: (chunks) => <strong>{chunks}</strong>,
						})}
					</p>
				</section>
			</PageContainer>
		</>
	);
};

export default ConformityPage;
