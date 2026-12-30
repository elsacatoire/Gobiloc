"use client";

import SectionTitle from "@/app/components/common/SectionTitle";
import { Card, CardContent, CardHeader } from "@/app/components/ui/card";
import { useTranslations } from "next-intl";

const devices = ["iphone", "android", "computer"] as const;

// How to install Gobiloc, for each kind of device. Hidden by CSS inside the
// installed app.
const InstallHelp = () => {
	const t = useTranslations("profile.install");
	return (
		<Card className="[@media(display-mode:standalone)]:hidden">
			<CardHeader>
				<SectionTitle>{t("title")}</SectionTitle>
			</CardHeader>
			<CardContent className="flex flex-col gap-3 text-sm">
				<p>{t("intro")}</p>
				<ul className="flex flex-col gap-2">
					{devices.map((device) => (
						<li key={device}>
							{t.rich(device, {
								device: (chunks) => <strong>{chunks}</strong>,
							})}
						</li>
					))}
				</ul>
			</CardContent>
		</Card>
	);
};

export default InstallHelp;
