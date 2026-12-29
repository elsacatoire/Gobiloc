"use client";

import isAuth from "@/utils/auth/isAuth";
import { useAuth } from "@/utils/auth/useAuth";
import { useTranslations } from "next-intl";

const MessagesPage = () => {
	const t = useTranslations("about.messages");
	const { user } = useAuth();

	return (
		<div>
			<div>{t("placeholder")}</div>
			{user && <p>{t("greeting", { username: user.username })}</p>}
		</div>
	);
};

export default isAuth(MessagesPage);
