"use client";

import { LanguageSwitch } from "@/app/components/settings/LanguageSwitch";
import { WritingStyleSwitch } from "@/app/components/settings/WritingStyleSwitch";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";

export function FooterDesktop() {
	const t = useTranslations("common.footer");
	const footerLinks = [
		{ key: 1, href: "/gobiloc", text: t("about") },
		{ key: 2, href: "/gobiloc/contact", text: t("contact") },
		{ key: 3, href: "/gobiloc/terms", text: t("terms") },
		{ key: 4, href: "/gobiloc/privacy", text: t("privacy") },
	];

	const pathname = usePathname();

	return (
		<div className="flex justify-between bg-gray-800 text-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] items-center text-xs">
			<div>
				<p>{t("copyright")}</p>
				<p>{t("madeWith")}</p>
				<p>Python, Django Rest Framework, PostgreSQL</p>
			</div>
			<div className="flex items-center gap-4">
				<LanguageSwitch />
				<WritingStyleSwitch />
				{footerLinks.map((link) => (
					<Link
						key={link.key}
						href={link.href}
						className={`flex items-center gap-1 ${
							pathname === link.href
								? "text-amber-300 font-bold underline decoration-wavy underline-offset-4"
								: ""
						}`}
					>
						{link.text}
					</Link>
				))}
			</div>
		</div>
	);
}
