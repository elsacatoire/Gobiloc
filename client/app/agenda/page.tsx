"use client";

import PageContainer from "@/app/components/common/PageContainer";
import PageTitle from "@/app/components/common/PageTitle";
import isAuth from "@/utils/auth/isAuth";
import { useTranslations } from "next-intl";
import React from "react";

const AgendaPage = () => {
	const t = useTranslations("about.agenda");
	const tTitles = useTranslations("common.titles");

	return (
		<PageContainer>
			<PageTitle hidden>{tTitles("agenda")}</PageTitle>
			<p>{t("placeholder")}</p>
		</PageContainer>
	);
};

export default isAuth(AgendaPage);
