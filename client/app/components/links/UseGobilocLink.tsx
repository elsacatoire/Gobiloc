"use client";

import SectionTitle from "@/app/components/common/SectionTitle";
import { Button } from "@/app/components/ui/button";
import { useTranslations } from "next-intl";
import Link from "next/link";
import React from "react";

const UseGobilocLink = () => {
	const t = useTranslations("common.links.useGobiloc");

	return (
		<div>
			<section className="flex flex-col gap-4">
				<SectionTitle>{t("title")}</SectionTitle>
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
