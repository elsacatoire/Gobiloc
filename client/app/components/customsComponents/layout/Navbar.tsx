"use client";

import { useAuth } from "@/utils/auth/useAuth";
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

export function NavigationBar() {
	const t = useTranslations("common.nav");
	const { isAuthenticated, user } = useAuth();
	const pathname = usePathname();

	if (!isAuthenticated) {
		return <nav />;
	}

	if (!user?.flat_id) {
		return (
			<nav className="bg-gray-800 h-[calc(1rem+env(safe-area-inset-bottom))]" />
		);
	}

	return (
		<nav>
			<ul className="flex justify-between bg-gray-800 text-white p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:justify-end sm:gap-x-4 sm:pr-7">
				{menuItems.map((item) => (
					<li key={item.href} className="flex px-2">
						<Link
							href={item.href}
							className={`flex flex-col items-center gap-1 ${
								pathname === item.href
									? "text-amber-300 font-bold underline decoration-wavy underline-offset-2"
									: ""
							}`}
						>
							<item.icon strokeWidth={1} className="w-6 h-6" />
							<span className="text-xs">{t(item.label)}</span>
						</Link>
					</li>
				))}
			</ul>
		</nav>
	);
}
