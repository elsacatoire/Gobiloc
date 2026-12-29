"use client";

import PageStatus from "@/app/components/common/PageStatus";
import { Button } from "@/app/components/ui/button";
import { Card, CardContent, CardHeader } from "@/app/components/ui/card";
import type { ChecklistType } from "@/types/ChecklistType";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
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
	const router = useRouter();
	const t = useTranslations("home.news");

	return (
		<Card className="w-full">
			<CardHeader className="font-bold">{t("title")}</CardHeader>
			<CardContent>
				<PageStatus isLoading={isLoading} error={error} />
				<ul className="flex flex-col gap-3 md:gap-8 align-middle md:flex-row">
					{checklists.map((checklist) => (
						<li key={checklist.id} className="w-full">
							<Button
								className="w-full"
								variant={"secondary"}
								onClick={() => router.push(`/list/${checklist.id}`)}
							>
								{t("list", { name: checklist.name })}
							</Button>
						</li>
					))}
				</ul>
			</CardContent>
		</Card>
	);
};

export default FlatNewsCard;
