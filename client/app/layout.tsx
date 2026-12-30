import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ConfirmProvider } from "@/context/ConfirmProvider";
import { QueryProvider } from "@/context/QueryProvider";
import { I18nProvider } from "@/i18n/I18nProvider";
import {
	LOCALE_COOKIE,
	WRITING_COOKIE,
	resolveLocale,
	resolveWritingStyle,
} from "@/i18n/config";
import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import type { ReactNode } from "react";
import AppShell from "./components/layout/AppShell";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
	// The name under the icon of an iPhone.
	appleWebApp: { title: "Gobiloc" },
};

export const viewport: Viewport = {
	themeColor: "#fbbf24",
	// The page goes to the edges of the screen; AppShell keeps its content away from the notch.
	viewportFit: "cover",
};

type RootLayoutProps = {
	children: ReactNode;
};

// The language is chosen on the server, so that the first HTML and <html lang> are right.
const RootLayout = async ({ children }: RootLayoutProps) => {
	const cookieStore = await cookies();
	const locale = resolveLocale(
		cookieStore.get(LOCALE_COOKIE)?.value,
		(await headers()).get("accept-language"),
	);
	const writingStyle = resolveWritingStyle(
		cookieStore.get(WRITING_COOKIE)?.value,
	);

	return (
		<html lang={locale}>
			<body className={inter.className}>
				<I18nProvider locale={locale} writingStyle={writingStyle}>
					<QueryProvider>
						<AuthProvider>
							<ConfirmProvider>
								<AppShell>{children}</AppShell>
							</ConfirmProvider>
						</AuthProvider>
					</QueryProvider>
				</I18nProvider>
			</body>
		</html>
	);
};

export default RootLayout;
