"use client";

import LogoFullName from "@/app/components/common/LogoFullName";
import PageTitle from "@/app/components/common/PageTitle";
import LanguageSwitch from "@/app/components/settings/LanguageSwitch";
import ThemeSwitch from "@/app/components/settings/ThemeSwitch";
import WritingStyleSwitch from "@/app/components/settings/WritingStyleSwitch";
import { Button } from "@/app/components/ui/button";
import { useTranslations } from "next-intl";
import Link from "next/link";

// Decorative bubbles, placed and animated by the CSS.
const bubbles = Array.from({ length: 10 }, (_, i) => i);

const LandingPage = () => {
	const t = useTranslations("auth.landing");
	return (
		<>
			<div className="relative flex flex-col items-center justify-center">
				<PageTitle className="mb-4 text-center">{t("welcome")}</PageTitle>
				<div className="flex justify-center items-center w-full">
					<LogoFullName />
				</div>
				<p>{t("tagline")}</p>
				<div className="flex flex-col md:flex-row items-center justify-center w-full mt-4">
					<Button asChild className="mr-0 md:mr-3 mb-3 md:mb-0" variant="cta">
						<Link href="/register">{t("register")}</Link>
					</Button>
					<Button asChild>
						<Link href="/login/user">{t("login")}</Link>
					</Button>
				</div>
				<LanguageSwitch className="relative z-10 mt-6 text-sm" />
				<WritingStyleSwitch className="relative z-10 mt-3 text-sm" />
				<ThemeSwitch className="relative z-10 mt-3 text-sm" />
				<div className="fixed bottom-0 left-0 w-full h-full pointer-events-none overflow-hidden">
					{bubbles.map((bubble) => (
						<div
							key={bubble}
							className="bubble absolute bg-info/50 rounded-full"
						/>
					))}
				</div>
			</div>
		</>
	);
};

export default LandingPage;
