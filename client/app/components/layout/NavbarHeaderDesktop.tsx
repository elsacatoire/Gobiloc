"use client";

import Avatar from "@/app/components/common/Avatar";
import LogoLetter from "@/app/components/common/LogoLetter";
import { useAuth } from "@/utils/auth/useAuth";
import { avatarSrc } from "@/utils/avatar";
import { FolderOpen, Pentagon, PiggyBank, SquareCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";

const menuItems = [
	{ href: "/", icon: Pentagon, label: "home" },
	{ href: "/list", icon: SquareCheck, label: "lists" },
	{ href: "/expense", icon: PiggyBank, label: "budget" },
	{ href: "/documents", icon: FolderOpen, label: "documents" },
] as const;

export function NavBarDesktop() {
	const t = useTranslations("common");
	const { isAuthenticated, user } = useAuth();
	const profileImgSrc = avatarSrc(user?.avatar);
	const pathname = usePathname();

	return (
		<header className="fixed top-0 left-0 w-full shadow-md z-50">
			<div className="flex justify-between items-center bg-gradient-to-r from-amber-200 to-amber-500 p-4 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]">
				<div className="px-4 flex gap-1 justify-start items-center">
					<Link
						href="/"
						className="flex h-8 w-auto items-center justify-center rounded-full"
					>
						<LogoLetter />
					</Link>
					<h1 className="font-bold text-2xl hidden lg:block text-gray-800">
						{"obiloc"}
					</h1>
				</div>
				{isAuthenticated && (
					<nav className="flex justify-end">
						<ul className="flex justify-between sm:justify-end sm:gap-x-4 sm:pr-7">
							{menuItems.map((item) => (
								<li key={item.href} className="flex px-1 md:px-2 text-gray-800">
									<Link
										href={item.href}
										className={`flex items-center gap-1 ${
											pathname === item.href
												? "text-teal-700 font-bold underline decoration-wavy underline-offset-4"
												: ""
										}`}
									>
										<item.icon strokeWidth={2} className="w-6 h-6" />
										<span className="font-bold">{t(`nav.${item.label}`)}</span>
									</Link>
								</li>
							))}
						</ul>
						<Link
							href="/profile"
							className={
								pathname === "/profile"
									? "border-4 border-teal-400 rounded-full border-dashed"
									: ""
							}
						>
							<Avatar src={profileImgSrc} alt={t("header.profileAlt")} />
						</Link>
					</nav>
				)}
			</div>
		</header>
	);
}
