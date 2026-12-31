"use client";

import { useTranslations } from "next-intl";
import Image from "next/image";

const LogoFullName = () => {
	const t = useTranslations("common.logo");

	return (
		<Image
			src="/images/gobilocShort.png"
			height={50}
			width={500}
			alt={t("fullNameAlt")}
			// The picture has a white background: in a dark page, it looks like a plate.
			className="min-w-10 max-w-lg rounded-lg"
		/>
	);
};

export default LogoFullName;
