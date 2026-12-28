"use client";

import AuthContext from "@/context/AuthContext";
import isAuth from "@/utils/auth/isAuth";
import { useTranslations } from "next-intl";
import React, { useContext } from "react";

const Messages = () => {
	const t = useTranslations("about.messages");
	const { user } = useContext(AuthContext);

	return (
		<div>
			<div>{t("placeholder")}</div>
			{user && <p>{t("greeting", { username: user.username })}</p>}
		</div>
	);
};

export default isAuth(Messages);
