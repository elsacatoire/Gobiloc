"use client";

import Avatar from "@/app/components/common/Avatar";
import SectionTitle from "@/app/components/common/SectionTitle";
import FlatmatePopover from "@/app/components/flatmates/FlatmatePopover";
import FlatmateStatusBadge from "@/app/components/flatmates/FlatmateStatusBadge";
import { buttonVariants } from "@/app/components/ui/button";
import { Card, CardContent, CardHeader } from "@/app/components/ui/card";
import type { FlatmateType } from "@/types/FlatType";
import { avatarSrc } from "@/utils/avatar";
import { useTranslations } from "next-intl";
import React from "react";
import MealNotes from "./MealNotes";

type FlatmatesCardProps = {
	flatmates: FlatmateType[];
};

const FlatmatesCard = ({ flatmates }: FlatmatesCardProps) => {
	const t = useTranslations("home.flatmates");

	return (
		<Card className="w-full">
			<CardHeader>
				<SectionTitle>{t("title")}</SectionTitle>
			</CardHeader>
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
										className="h-8 w-8"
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
