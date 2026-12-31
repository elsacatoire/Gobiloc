"use client";

import { Button } from "@/app/components/ui/button";
import { Card } from "@/app/components/ui/card";
import type { ChecklistType } from "@/types/ChecklistType";
import { categoryName } from "@/utils/checklistCategories";
import { formatDate } from "@/utils/formatDate";
import { Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";

type ChecklistCardProps = {
	checklist: ChecklistType;
	onDelete?: (id: number) => void;
};

const ChecklistCard = ({ checklist, onDelete }: ChecklistCardProps) => {
	const t = useTranslations("lists");
	const locale = useLocale();
	const tasksLeft = checklist.tasks.filter((task) => !task.done).length;
	let tasksText = t("card.tasksLeft", { count: tasksLeft });
	if (checklist.tasks.length === 0) {
		tasksText = t("card.noTask");
	} else if (tasksLeft === 0) {
		tasksText = t("card.allDone");
	}
	return (
		<Card>
			<div className="flex p-3 bg-secondary/20">
				<Link href={`/list/${checklist.id}`}>
					<div className="w-60">
						<p className="font-light text-xs">
							{formatDate(checklist.updated_at, locale)}
						</p>
						<p className="font-semibold">{checklist.name}</p>
						<p>{t(`categories.${categoryName(checklist.category)}`)}</p>
						<p className="text-sm text-hint">{tasksText}</p>
					</div>
				</Link>
				{onDelete && (
					<div className="flex-1 flex justify-end items-center">
						<Button
							variant="destructive"
							size="icon"
							aria-label={t("card.deleteLabel", { name: checklist.name })}
							onClick={() => onDelete(checklist.id)}
						>
							<Trash2 strokeWidth={1} className="h-5 w-5 justify-center" />
						</Button>
					</div>
				)}
			</div>
		</Card>
	);
};

export default ChecklistCard;
