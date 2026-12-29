"use client";

import { Button } from "@/app/components/ui/button";
import { Card } from "@/app/components/ui/card";
import { getCategoryName } from "@/app/enums/ChecklistCategoryEnum";
import type { ChecklistType } from "@/types/ChecklistType";
import { formatDate } from "@/utils/formatDate";
import { Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import type React from "react";

type ChecklistCardProps = {
	list: ChecklistType;
	onDelete?: (id: number) => void;
};

const ChecklistCard: React.FC<ChecklistCardProps> = ({ list, onDelete }) => {
	const t = useTranslations("lists");
	const locale = useLocale();
	const tasksLeft = list.tasks.filter((task) => !task.done).length;
	let tasksText = t("card.tasksLeft", { count: tasksLeft });
	if (list.tasks.length === 0) {
		tasksText = t("card.noTask");
	} else if (tasksLeft === 0) {
		tasksText = t("card.allDone");
	}
	return (
		<Card>
			<div className="flex p-3 bg-teal-50">
				<Link href={`/list/${list.id}`}>
					<div className="w-60">
						<p className="font-light text-xs">
							{formatDate(list.updated_at, locale)}
						</p>
						<p className="font-semibold">{list.name}</p>
						<p>{t(`categories.${getCategoryName(list.category)}`)}</p>
						<p className="text-sm text-slate-700">{tasksText}</p>
					</div>
				</Link>
				{onDelete && (
					<div className="flex-1 flex justify-end items-center">
						<Button
							variant="destructive"
							size="icon"
							aria-label={t("card.deleteLabel", { name: list.name })}
							onClick={() => onDelete(list.id)}
						>
							<Trash2
								strokeWidth={1}
								color="white"
								className="h-5 w-5 justify-center"
							/>
						</Button>
					</div>
				)}
			</div>
		</Card>
	);
};

export default ChecklistCard;
