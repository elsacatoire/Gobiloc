"use client";

import PageContainer from "@/app/components/common/PageContainer";
import PageTitle from "@/app/components/common/PageTitle";
import SectionTitle from "@/app/components/common/SectionTitle";
import { useTranslations } from "next-intl";
import React from "react";

const TermsPage = () => {
	const t = useTranslations("legal.terms");

	return (
		<>
			<PageContainer width="text">
				<PageTitle>{t("title")}</PageTitle>

				<p>{t("intro")}</p>

				<section className="flex flex-col gap-2">
					<SectionTitle>{t("sections.acceptance.title")}</SectionTitle>
					<p>{t("sections.acceptance.p1")}</p>
				</section>

				<section className="flex flex-col gap-2">
					<SectionTitle>{t("sections.services.title")}</SectionTitle>
					<p>{t("sections.services.p1")}</p>
				</section>

				<section className="flex flex-col gap-2">
					<SectionTitle>{t("sections.use.title")}</SectionTitle>
					<p>{t("sections.use.p1")}</p>
				</section>

				<section className="flex flex-col gap-2">
					<SectionTitle>
						{t("sections.intellectualProperty.title")}
					</SectionTitle>
					<p>{t("sections.intellectualProperty.p1")}</p>
				</section>

				<section className="flex flex-col gap-2">
					<SectionTitle>{t("sections.liability.title")}</SectionTitle>
					<p>{t("sections.liability.p1")}</p>
				</section>

				<section className="flex flex-col gap-2">
					<SectionTitle>{t("sections.changes.title")}</SectionTitle>
					<p>{t("sections.changes.p1")}</p>
				</section>

				<p>
					{t.rich("contact", {
						strong: (chunks) => <strong>{chunks}</strong>,
					})}
				</p>
			</PageContainer>
		</>
	);
};

export default TermsPage;
