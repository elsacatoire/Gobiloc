"use client";

import { useTranslations } from "next-intl";
import Image from "next/image";

const LogoLetter = () => {
	const t = useTranslations("common.logo");

	return (
		<Image
			src="/images/logoShortClear.png"
			width={30}
			height={30}
			alt={t("letterAlt")}
			priority
		/>
	);
};

export default LogoLetter;
