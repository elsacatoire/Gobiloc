import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { I18nProvider } from "@/i18n/I18nProvider";
import { LOCALE_COOKIE, resolveLocale } from "@/i18n/config";
import { cookies, headers } from "next/headers";
import type { ReactNode } from "react";
import { AppShell } from "./components/customsComponents/layout/AppShell";

const inter = Inter({ subsets: ["latin"] });

type RootLayoutProps = {
	children: ReactNode;
};

// The language is chosen on the server, from the cookie of the user or the
// languages of the browser: the first HTML is already in the right language,
// and <html lang> is right too.
const RootLayout = async ({ children }: RootLayoutProps) => {
	const locale = resolveLocale(
		(await cookies()).get(LOCALE_COOKIE)?.value,
		(await headers()).get("accept-language"),
	);

	return (
		<html lang={locale}>
			<body className={inter.className}>
				<I18nProvider locale={locale}>
					<AuthProvider>
						<AppShell>{children}</AppShell>
					</AuthProvider>
				</I18nProvider>
			</body>
		</html>
	);
};

export default RootLayout;
