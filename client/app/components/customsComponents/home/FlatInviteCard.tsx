"use client";

import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader } from "../../ui/card";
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
