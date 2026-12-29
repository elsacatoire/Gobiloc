"use client";

import { Card, CardContent, CardHeader } from "@/app/components/ui/card";
import { useTranslations } from "next-intl";
import InviteCode from "./InviteCode";

const FlatInviteCard = () => {
	const t = useTranslations("home.manageFlat");

	return (
		<Card>
			<CardHeader className="font-bold">{t("title")}</CardHeader>
			<CardContent className="flex flex-col gap-1 md:max-w-xl md:m-auto">
				<InviteCode />
			</CardContent>
		</Card>
	);
};

export default FlatInviteCard;
