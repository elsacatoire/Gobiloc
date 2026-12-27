"use client";

import LogoFullName from "@/app/components/customsComponents/design/LogoFullName";
import { LanguageSwitch } from "@/app/components/customsComponents/settings/LanguageSwitch";
import { WritingStyleSwitch } from "@/app/components/customsComponents/settings/WritingStyleSwitch";
import { Button } from "@/app/components/ui/button";
import { useTranslations } from "next-intl";
import Link from "next/link";

// Decorative bubbles, placed and animated by the CSS.
const bubbles = Array.from({ length: 10 }, (_, i) => i);

export default function LandingPage() {
	const t = useTranslations("auth.landing");
	return (
		<>
			<div className="relative flex flex-col items-center justify-center">
				<h2 className="text-xl md:text-2xl mb-4 text-center">{t("welcome")}</h2>
				<div className="flex justify-center items-center w-full">
					<LogoFullName />
				</div>
				<p>{t("tagline")}</p>
				<div className="flex flex-col md:flex-row items-center justify-center w-full mt-4">
					<Link href="/register">
						<Button
							className="mr-0 md:mr-3 mb-3 md:mb-0"
							variant="defaultSecondary"
						>
							{t("register")}
						</Button>
					</Link>
					<Link href="/login/user">
						<Button>{t("login")}</Button>
					</Link>
				</div>
				<LanguageSwitch className="relative z-10 mt-6 text-sm" />
				<WritingStyleSwitch className="relative z-10 mt-3 text-sm" />
				<div className="fixed bottom-0 left-0 w-full h-full pointer-events-none overflow-hidden">
					{bubbles.map((bubble) => (
						<div
							key={bubble}
							className="bubble absolute bg-blue-400 rounded-full"
						/>
					))}
				</div>
			</div>
		</>
	);
}
