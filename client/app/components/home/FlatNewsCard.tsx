"use client";

import PageStatus from "@/app/components/common/PageStatus";
import SectionTitle from "@/app/components/common/SectionTitle";
import { Button } from "@/app/components/ui/button";
import { Card, CardContent, CardHeader } from "@/app/components/ui/card";
import type { ChecklistType } from "@/types/ChecklistType";
import { useTranslations } from "next-intl";
import Link from "next/link";
import type React from "react";

type NewsProps = {
	checklists: ChecklistType[];
	isLoading: boolean;
	error: Error | null;
};

const FlatNewsCard: React.FC<NewsProps> = ({
	checklists,
	isLoading,
	error,
}) => {
	const t = useTranslations("home.news");

	return (
		<Card className="w-full">
			<CardHeader>
				<SectionTitle>{t("title")}</SectionTitle>
			</CardHeader>
			<CardContent>
				<PageStatus isLoading={isLoading} error={error} />
				<ul className="flex flex-col gap-3 md:gap-8 align-middle md:flex-row">
					{checklists.map((checklist) => (
						<li key={checklist.id} className="w-full">
							<Button asChild className="w-full" variant="secondary">
								<Link href={`/list/${checklist.id}`}>
									{t("list", { name: checklist.name })}
								</Link>
							</Button>
						</li>
					))}
				</ul>
			</CardContent>
		</Card>
	);
};

export default FlatNewsCard;
