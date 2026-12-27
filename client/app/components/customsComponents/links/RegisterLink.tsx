"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import React from "react";

const RegisterLink = () => {
	const t = useTranslations("common.links.register");

	return (
		<section className="flex flex-col gap-4 md:gap-8">
			<h2 className="text-lg md:text-2xl font-semibold">{t("title")}</h2>
			<p>{t("text")}</p>
			<div className="flex justify-center space-x-4">
				<Link
					href="/register"
					className="bg-teal-700 text-white px-4 py-2 rounded hover:bg-teal-800"
				>
					{t("submit")}
				</Link>
			</div>
		</section>
	);
};

export default RegisterLink;
