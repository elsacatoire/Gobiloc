"use client";

import SectionTitle from "@/app/components/common/SectionTitle";
import { Button } from "@/app/components/ui/button";
import { useTranslations } from "next-intl";
import Link from "next/link";
import React from "react";

const RegisterLink = () => {
	const t = useTranslations("common.links.register");

	return (
		<section className="flex flex-col gap-4">
			<SectionTitle>{t("title")}</SectionTitle>
			<p>{t("text")}</p>
			<div className="flex justify-center space-x-4">
				<Button asChild>
					<Link href="/register">{t("submit")}</Link>
				</Button>
			</div>
		</section>
	);
};

export default RegisterLink;
