"use client";

import PageContainer from "@/app/components/common/PageContainer";
import PageTitle from "@/app/components/common/PageTitle";
import { useAuth } from "@/utils/auth/useAuth";
import withAuth from "@/utils/auth/withAuth";
import { useTranslations } from "next-intl";

const MessagesPage = () => {
	const t = useTranslations("about.messages");
	const tTitles = useTranslations("common.titles");
	const { user } = useAuth();

	return (
		<PageContainer>
			<PageTitle hiddenOnPhone>{tTitles("messages")}</PageTitle>
			<p>{t("placeholder")}</p>
			{user && <p>{t("greeting", { username: user.username })}</p>}
		</PageContainer>
	);
};

export default withAuth(MessagesPage);
