"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import React from "react";

const UseGobilocLink = () => {
	const t = useTranslations("common.links.useGobiloc");

	return (
		<div>
			<section className="flex flex-col gap-4 md:gap-8">
				<h2 className="text-lg md:text-2xl font-semibold">{t("title")}</h2>
				<div className="flex flex-col gap-4">
					<p>{t("loginText")}</p>
					<Link
						className="bg-teal-700 text-white px-4 py-2 rounded hover:bg-teal-800 mx-auto"
						href="/login"
					>
						{t("login")}
					</Link>
				</div>
				<div className="flex flex-col gap-2">
					<p>{t("homeText")}</p>
					<Link
						className="bg-teal-700 text-white px-4 py-2 rounded hover:bg-teal-800 text-center mx-auto"
						href="/login"
					>
						{t("home")}
					</Link>
				</div>
			</section>
		</div>
	);
};

export default UseGobilocLink;
