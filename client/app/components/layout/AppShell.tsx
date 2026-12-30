"use client";

import WakeUpNotice from "@/app/components/common/WakeUpNotice";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import FooterDesktop from "./FooterDesktop";
import HeaderDesktop from "./HeaderDesktop";
import HeaderMobile from "./HeaderMobile";
import NavigationBar from "./NavigationBar";

const APP_NAME = "Gobiloc";

type AppShellProps = {
	children: ReactNode;
};

// The frame around every page: headers, menus and the title of the tab.
const AppShell = ({ children }: AppShellProps) => {
	const pathname = usePathname();
	const t = useTranslations("common.titles");

	const getTitle = () => {
		if (pathname.startsWith("/list")) return t("lists");
		if (pathname.startsWith("/login")) return t("login");
		if (pathname.startsWith("/gobiloc")) return t("about");
		if (pathname.startsWith("/flatmate")) return t("flatmate");
		switch (pathname) {
			case "/profile":
				return t("profile");
			case "/agenda":
				return t("agenda");
			case "/expense":
				return t("budget");
			case "/join":
				return t("join");
			case "/documents":
				return t("documents");
			case "/messages":
				return t("messages");
			case "/register":
				return t("register");
			default:
				return APP_NAME;
		}
	};
	const title = getTitle();

	return (
		<>
			{/* A client component cannot export metadata: React moves this tag to <head>. */}
			<title>{title === APP_NAME ? APP_NAME : `${title} · ${APP_NAME}`}</title>
			<div className="flex flex-col h-full">
				<header className="hidden md:block">
					<HeaderDesktop />
				</header>
				<header className="md:hidden">
					<HeaderMobile title={title} />
				</header>
				<WakeUpNotice />
				<main className="flex-grow p-4 pt-[calc(5rem+env(safe-area-inset-top))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] md:mt-10">
					{children}
				</main>
				<footer className="md:hidden">
					<NavigationBar />
				</footer>
				<footer className="hidden md:block">
					<FooterDesktop />
				</footer>
			</div>
		</>
	);
};

export default AppShell;
