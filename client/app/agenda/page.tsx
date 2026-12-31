"use client";

import PageContainer from "@/app/components/common/PageContainer";
import PageTitle from "@/app/components/common/PageTitle";
import withAuth from "@/utils/auth/withAuth";
import { useTranslations } from "next-intl";

const AgendaPage = () => {
	const t = useTranslations("about.agenda");
	const tTitles = useTranslations("common.titles");

	return (
		<PageContainer>
			<PageTitle hiddenOnPhone>{tTitles("agenda")}</PageTitle>
			<p>{t("placeholder")}</p>
		</PageContainer>
	);
};

export default withAuth(AgendaPage);
