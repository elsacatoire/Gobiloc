"use client";

import isAuth from "@/utils/auth/isAuth";
import { useTranslations } from "next-intl";
import React from "react";

const Agenda = () => {
	const t = useTranslations("about.agenda");

	return (
		<div>
			<div>{t("placeholder")}</div>
		</div>
	);
};

export default isAuth(Agenda);
