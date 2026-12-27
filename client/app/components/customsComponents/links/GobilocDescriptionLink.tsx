"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import React from "react";

const GobilocDescriptionLink = () => {
	const t = useTranslations("common.links.about");

	return (
		<Link
			href={"/gobiloc"}
			className="text-orange-700 visited:text-orange-800 underline  text-center"
		>
			{t("label")}
		</Link>
	);
};

export default GobilocDescriptionLink;
