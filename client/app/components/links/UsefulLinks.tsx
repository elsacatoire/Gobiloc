"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import React from "react";

const UsefulLinks = () => {
	const t = useTranslations("common.links.useful");

	return (
		<section className="flex flex-col gap-4 md:gap-8 max-w-4xl mx-auto">
			<h2 className="text-lg md:text-2xl font-semibold">{t("title")}</h2>
			<p>{t("text")}</p>
			<div className="flex flex-wrap gap-2 justify-between underline text-teal-700 hover:underline font-semibold">
				<Link href="/gobiloc/terms">{t("terms")}</Link>
				<Link href="/gobiloc/privacy">{t("privacy")}</Link>
			</div>
		</section>
	);
};

export default UsefulLinks;
