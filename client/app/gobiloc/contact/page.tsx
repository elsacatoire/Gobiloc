"use client";

import PageContainer from "@/app/components/common/PageContainer";
import PageTitle from "@/app/components/common/PageTitle";
import ContactLink from "@/app/components/links/ContactLink";
import UseGobilocLink from "@/app/components/links/UseGobilocLink";
import { useTranslations } from "next-intl";

const ContactPage = () => {
	const t = useTranslations("common.footer");
	return (
		<PageContainer width="text">
			<PageTitle hiddenOnPhone>{t("contact")}</PageTitle>
			<ContactLink />
			<UseGobilocLink />
		</PageContainer>
	);
};

export default ContactPage;
