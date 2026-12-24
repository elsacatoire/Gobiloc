"use client";

import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { usePathname } from "next/navigation";
import type React from "react";
import type { FC } from "react";
import { FooterDesktop } from "./components/customsComponents/layout/FooterDesktop";
import { HeaderMobile } from "./components/customsComponents/layout/HeaderMobile";
import { NavigationBar } from "./components/customsComponents/layout/Navbar";
import { NavBarDesktop } from "./components/customsComponents/layout/NavbarHeaderDesktop";

const inter = Inter({ subsets: ["latin"] });

type RootLayoutProps = {
	children: React.ReactNode;
};

const RootLayout: FC<RootLayoutProps> = ({ children }) => {
	const pathname = usePathname();

	const getTitle = () => {
		if (pathname.startsWith("/list")) return "Listes";
		if (pathname.startsWith("/login")) return "Connexion";
		if (pathname.startsWith("/gobiloc")) return "À propos";
		switch (pathname) {
			case "/profile":
				return "Profil";
			case "/agenda":
				return "Agenda";
			case "/expense":
				return "Budget";
			case "/messages":
				return "Bulles";
			case "/register":
				return "Créer un compte";
			default:
				return "Gobiloc";
		}
	};
	const title = getTitle();

	return (
		<html lang="fr">
			<AuthProvider>
				{/* The layout is a client component: the title is set here, not with the metadata export. */}
				<title>{title === "Gobiloc" ? "Gobiloc" : `${title} · Gobiloc`}</title>
				<body className={inter.className}>
					<div className="flex flex-col h-full">
						<header className="hidden md:block">
							<NavBarDesktop />
						</header>
						<header className="md:hidden">
							<HeaderMobile title={title} />
						</header>
						<main className="flex-grow pt-20 p-4 md:mt-10">{children}</main>
						<footer className="md:hidden">
							<NavigationBar />
						</footer>
						<footer className="hidden md:block">
							<FooterDesktop />
						</footer>
					</div>
				</body>
			</AuthProvider>
		</html>
	);
};

export default RootLayout;
