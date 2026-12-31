"use client";

import Avatar from "@/app/components/common/Avatar";
import LogoLetter from "@/app/components/common/LogoLetter";
import { useAuth } from "@/utils/auth/useAuth";
import { avatarSrc } from "@/utils/avatar";
import { useTranslations } from "next-intl";
import Link from "next/link";
import MenuLink from "./MenuLink";
import { menuItems } from "./menuItems";

const HeaderDesktop = () => {
	const t = useTranslations("common");
	const { isAuthenticated, user } = useAuth();
	const profileImgSrc = avatarSrc(user?.avatar);

	return (
		// Yellow in both themes: `light` keeps the colours that go with it.
		<div className="light fixed top-0 left-0 w-full shadow-md z-50">
			<div className="flex justify-between items-center bg-gradient-to-r from-brand-soft to-brand text-brand-foreground p-4 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]">
				<div className="px-4 flex gap-1 justify-start items-center">
					<Link
						href="/"
						className="flex h-8 w-auto items-center justify-center rounded-full"
					>
						<LogoLetter />
					</Link>
					<p className="font-bold text-2xl hidden lg:block">{"obiloc"}</p>
				</div>
				{isAuthenticated && (
					<nav className="flex justify-end">
						<ul className="flex justify-between sm:justify-end sm:gap-x-4 sm:pr-7">
							{menuItems.map((item) => (
								<li key={item.href} className="flex px-1 md:px-2">
									<MenuLink
										href={item.href}
										className="flex items-center gap-1"
									>
										<item.icon strokeWidth={2} className="w-6 h-6" />
										<span className="font-bold">{t(`nav.${item.label}`)}</span>
									</MenuLink>
								</li>
							))}
						</ul>
						<MenuLink
							href="/profile"
							activeClassName="border-4 border-primary rounded-full border-dashed"
						>
							<Avatar src={profileImgSrc} alt={t("header.profileAlt")} />
						</MenuLink>
					</nav>
				)}
			</div>
		</div>
	);
};

export default HeaderDesktop;
