"use client";

import { LanguageSwitch } from "@/app/components/settings/LanguageSwitch";
import { WritingStyleSwitch } from "@/app/components/settings/WritingStyleSwitch";
import { useTranslations } from "next-intl";
import React from "react";
import MenuLink from "./MenuLink";

export function FooterDesktop() {
	const t = useTranslations("common.footer");
	const footerLinks = [
		{ key: 1, href: "/gobiloc", text: t("about") },
		{ key: 2, href: "/gobiloc/contact", text: t("contact") },
		{ key: 3, href: "/gobiloc/terms", text: t("terms") },
		{ key: 4, href: "/gobiloc/privacy", text: t("privacy") },
	];

	return (
		<div className="flex justify-between bg-inverse text-inverse-foreground p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] items-center text-xs">
			<div>
				<p>{t("copyright")}</p>
				<p>{t("madeWith")}</p>
				<p>Python, Django Rest Framework, PostgreSQL</p>
			</div>
			<div className="flex items-center gap-4">
				<LanguageSwitch />
				<WritingStyleSwitch />
				{footerLinks.map((link) => (
					<MenuLink
						key={link.key}
						href={link.href}
						className="flex items-center gap-1 aria-[current=page]:text-brand"
					>
						{link.text}
					</MenuLink>
				))}
			</div>
		</div>
	);
}
