"use client";

import LanguageSwitch from "@/app/components/settings/LanguageSwitch";
import ThemeSwitch from "@/app/components/settings/ThemeSwitch";
import WritingStyleSwitch from "@/app/components/settings/WritingStyleSwitch";
import { useTranslations } from "next-intl";
import MenuLink from "./MenuLink";

const FooterDesktop = () => {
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
			<div className="flex flex-col items-end gap-2">
				<div className="flex gap-4">
					<LanguageSwitch />
					<WritingStyleSwitch />
					<ThemeSwitch />
				</div>
				<div className="flex gap-4">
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
		</div>
	);
};

export default FooterDesktop;
