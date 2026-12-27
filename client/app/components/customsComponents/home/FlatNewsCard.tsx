"use client";

import type { ErrorKey } from "@/i18n/errors";
import type { ChecklistType } from "@/types/ChecklistType";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import type React from "react";
import { Button } from "../../ui/button";
import { Card, CardContent, CardHeader } from "../../ui/card";

type NewsProps = {
	checklists: ChecklistType[];
	isLoading: boolean;
	error: ErrorKey | null;
};

const FlatNewsCard: React.FC<NewsProps> = ({
	checklists,
	isLoading,
	error,
}) => {
	const router = useRouter();
	const t = useTranslations("home.news");
	const tCommon = useTranslations("common");
	const tErrors = useTranslations("errors");

	return (
		<Card className="w-full">
			<CardHeader className="font-bold">{t("title")}</CardHeader>
			<CardContent>
				{isLoading && <p>{tCommon("loading")}</p>}
				{error && <p>{tCommon("errorMessage", { message: tErrors(error) })}</p>}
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
