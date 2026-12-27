"use client";

import { useTranslations } from "next-intl";
import Image from "next/image";
import React from "react";

const LogoFullName = () => {
	const t = useTranslations("common.logo");

	return (
		<Image
			src="/images/gobilocShort.png"
			height={50}
			width={500}
			alt={t("fullNameAlt")}
			className="min-w-10 max-w-lg"
		/>
	);
};

export default LogoFullName;
