"use client";

import { useAuth } from "@/utils/auth/useAuth";
import { useTranslations } from "next-intl";
import MenuLink from "./MenuLink";
import { menuItems } from "./menuItems";

const NavigationBar = () => {
	const t = useTranslations("common.nav");
	const { isAuthenticated, user } = useAuth();

	if (!isAuthenticated) {
		return <nav />;
	}

	if (!user?.flat_id) {
		return (
			<nav className="bg-inverse h-[calc(1rem+env(safe-area-inset-bottom))]" />
		);
	}

	return (
		<nav>
			<ul className="flex justify-between bg-inverse text-inverse-foreground p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:justify-end sm:gap-x-4 sm:pr-7">
				{menuItems.map((item) => (
					<li key={item.href} className="flex px-2">
						<MenuLink
							href={item.href}
							className="flex flex-col items-center gap-1 aria-[current=page]:text-brand"
						>
							<item.icon strokeWidth={1} className="w-6 h-6" />
							<span className="text-xs">{t(item.label)}</span>
						</MenuLink>
					</li>
				))}
			</ul>
		</nav>
	);
};

export default NavigationBar;
