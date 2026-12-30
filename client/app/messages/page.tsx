"use client";

import PageContainer from "@/app/components/common/PageContainer";
import PageTitle from "@/app/components/common/PageTitle";
import isAuth from "@/utils/auth/isAuth";
import { useAuth } from "@/utils/auth/useAuth";
import { useTranslations } from "next-intl";

const MessagesPage = () => {
	const t = useTranslations("about.messages");
	const tTitles = useTranslations("common.titles");
	const { user } = useAuth();

	return (
		<PageContainer>
			<PageTitle hidden>{tTitles("messages")}</PageTitle>
			<p>{t("placeholder")}</p>
			{user && <p>{t("greeting", { username: user.username })}</p>}
		</PageContainer>
	);
};

export default isAuth(MessagesPage);
