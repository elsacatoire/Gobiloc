"use client";

import PageContainer from "@/app/components/common/PageContainer";
import PageTitle from "@/app/components/common/PageTitle";
import SectionTitle from "@/app/components/common/SectionTitle";
import { useTranslations } from "next-intl";

const PrivacyPage = () => {
	const t = useTranslations("legal.privacy");

	return (
		<>
			<PageContainer width="text">
				<PageTitle>{t("title")}</PageTitle>

				<p>{t("intro")}</p>

				<section className="flex flex-col gap-2">
					<SectionTitle>{t("sections.collection.title")}</SectionTitle>
					<p>{t("sections.collection.p1")}</p>
					<p>{t("sections.collection.p2")}</p>
					<p>{t("sections.collection.p3")}</p>
				</section>

				<section className="flex flex-col gap-2">
					<SectionTitle>{t("sections.use.title")}</SectionTitle>
					<p>{t("sections.use.p1")}</p>
				</section>

				<section className="flex flex-col gap-2">
					<SectionTitle>{t("sections.sharing.title")}</SectionTitle>
					<p>{t("sections.sharing.p1")}</p>
				</section>

				<section className="flex flex-col gap-2">
					<SectionTitle>{t("sections.security.title")}</SectionTitle>
					<p>{t("sections.security.p1")}</p>
				</section>

				<section className="flex flex-col gap-2">
					<SectionTitle>{t("sections.rights.title")}</SectionTitle>
					<p>{t("sections.rights.p1")}</p>
					<p>{t("sections.rights.p2")}</p>
					<p>{t("sections.rights.p3")}</p>
				</section>

				<section className="flex flex-col gap-2">
					<SectionTitle>{t("sections.cookies.title")}</SectionTitle>
					<p>{t("sections.cookies.p1")}</p>
					<ul className="list-disc list-inside">
						<li>{t("sections.cookies.item1")}</li>
						<li>{t("sections.cookies.item2")}</li>
						<li>{t("sections.cookies.item3")}</li>
						<li>{t("sections.cookies.item4")}</li>
						<li>{t("sections.cookies.item5")}</li>
					</ul>
					<p>{t("sections.cookies.p2")}</p>
					<p>{t("sections.cookies.p3")}</p>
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

export default PrivacyPage;
