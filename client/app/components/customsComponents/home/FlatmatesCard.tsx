"use client";

import Avatar from "@/app/profile/components/Avatar";
import { Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import React from "react";
import { Button } from "../../ui/button";
import { Card, CardContent, CardHeader } from "../../ui/card";

type FlatmatesCardProps = {
	flatmates: string[];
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
							<li key={mate}>
								<Button variant={"link"} className="flex gap-3">
									<Avatar
										src="/images/avatar5.jpg"
										alt={t("avatarAlt", { name: mate })}
										style="w-8"
									/>
									<p className="">{mate}</p>
									<Sun className="min-w-10" />
								</Button>
							</li>
						))}
					</ul>
				) : (
					<p>{t("empty")}</p>
				)}
			</CardContent>
		</Card>
	);
};

export default FlatmatesCard;
