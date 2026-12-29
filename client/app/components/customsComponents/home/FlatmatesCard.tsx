"use client";

import Avatar from "@/app/profile/components/Avatar";
import type { FlatmateType } from "@/types/FlatType";
import { avatarSrc } from "@/utils/avatar";
import { useTranslations } from "next-intl";
import React from "react";
import { buttonVariants } from "../../ui/button";
import { Card, CardContent, CardHeader } from "../../ui/card";
import FlatmatePopover from "../flatmates/FlatmatePopover";
import FlatmateStatusBadge from "../flatmates/FlatmateStatusBadge";
import MealNotes from "./MealNotes";

type FlatmatesCardProps = {
	flatmates: FlatmateType[];
};

const FlatmatesCard = ({ flatmates }: FlatmatesCardProps) => {
	const t = useTranslations("home.flatmates");

	return (
		<Card className="w-full">
			<CardHeader className="font-bold">{t("title")}</CardHeader>
			<CardContent className="px-0">
				{flatmates.length > 0 ? (
					<ul className="flex flex-col md:flex-row md:justify-evenly">
						{flatmates.map((mate) => (
							<li key={mate.id}>
								<FlatmatePopover
									flatmate={mate}
									className={`${buttonVariants({ variant: "link" })} flex gap-3`}
								>
									<Avatar
										src={avatarSrc(mate.avatar)}
										alt={t("avatarAlt", { name: mate.username })}
										style="w-8"
									/>
									<span>{mate.username}</span>
									<FlatmateStatusBadge flatmate={mate} />
								</FlatmatePopover>
							</li>
						))}
					</ul>
				) : (
					<p>{t("empty")}</p>
				)}
				<MealNotes flatmates={flatmates} />
			</CardContent>
		</Card>
	);
};

export default FlatmatesCard;
