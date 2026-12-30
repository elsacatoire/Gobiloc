"use client";

import { Button } from "@/app/components/ui/button";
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
					<Button asChild className="mx-auto">
						<Link href="/login">{t("login")}</Link>
					</Button>
				</div>
				<div className="flex flex-col gap-2">
					<p>{t("homeText")}</p>
					<Button asChild className="mx-auto">
						<Link href="/login">{t("home")}</Link>
					</Button>
				</div>
			</section>
		</div>
	);
};

export default UseGobilocLink;
