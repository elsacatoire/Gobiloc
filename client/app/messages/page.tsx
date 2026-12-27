"use client";

import AuthContext from "@/context/AuthContext";
import isAuth from "@/utils/auth/isAuth";
import { useTranslations } from "next-intl";
import React, { useContext } from "react";

const Messages = () => {
	const t = useTranslations("about.messages");
	const tErrors = useTranslations("errors");
	const context = useContext(AuthContext);

	if (!context) {
		return <div>{tErrors("contextMissing")}</div>;
	}

	const { user } = context;

	return (
		<div>
			<div>{t("placeholder")}</div>
			{user && <p>{t("greeting", { username: user.username })}</p>}
		</div>
	);
};

export default isAuth(Messages);
