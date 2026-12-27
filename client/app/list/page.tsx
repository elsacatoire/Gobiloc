"use client";

import { handleError } from "@/api/handleError";
import {
	deleteChecklist,
	fetchChecklists,
} from "@/api/services/checklistService";
import PageStatus from "@/app/components/customsComponents/common/PageStatus";
import { Card, CardContent } from "@/app/components/ui/card";
import { CreateList } from "@/app/list/components/CreateChecklist";
import { AppError, type ErrorKey } from "@/i18n/errors";
import isAuth from "@/utils/auth/isAuth";
import { useLoad } from "@/utils/useLoad";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { ChecklistType } from "../../types/ChecklistType";
import ChecklistCard from "./components/ChecklistCard";

function ChecklistPage() {
	const t = useTranslations("lists");
	/* ----- GET all Checklists ----- */
	const {
		data: checklists,
		setData: setChecklists,
		isLoading,
		error,
	} = useLoad(async () => {
		const data = await fetchChecklists();
		if (!Array.isArray(data)) {
			throw new AppError("invalidData");
		}
		return [...data].sort(
			(a, b) =>
				new Date(b.updateDate).getTime() - new Date(a.updateDate).getTime(),
		);
	});
	const checklist = checklists ?? [];
	// A failed action takes the place of the page, like a failed load.
	const [actionError, setActionError] = useState<ErrorKey | null>(null);

	/* ----- DELETE a checklist ----- */
	const handleDeleteChecklist = async (idToDelete: number) => {
		if (!window.confirm(t("overview.deleteConfirm"))) {
			return;
		}
		try {
			await deleteChecklist(idToDelete);
			setChecklists(
				checklist.filter((checklist) => checklist.id !== idToDelete),
			);
		} catch (error) {
			setActionError(handleError(error));
		}
	};

	/* ----- Render Loading or Error State ----- */
	if (isLoading || error || actionError) {
		return <PageStatus isLoading={isLoading} error={error ?? actionError} />;
	}

	/* ----- Render when everything is cooooool ----- */
	return (
		<div className="flex flex-col">
			<div className="flex flex-grow flex-col content-between px-6 md:max-w-4xl md:m-auto">
				<div className="flex flex-wrap justify-center gap-3 sm:gap-8">
					<div className="md:w-full">
						<Card className="flex max-w-sm md:m-auto sm:h-full min-w-80">
							<CardContent className="flex justify-between items-center p-3 w-full">
								<p className="font-bold">{t("overview.create")}</p>
								<CreateList />
							</CardContent>
						</Card>
					</div>
					{checklist && checklist.length > 0 ? (
						checklist.map((checklist: ChecklistType) => (
							<ChecklistCard
								key={checklist.id}
								list={checklist}
								onDelete={() => handleDeleteChecklist(checklist.id)}
							/>
						))
					) : (
						<div className="flex flex-col items-center justify-center w-full mt-10">
							<p className="text-lg font-semibold text-gray-500">
								{t("overview.empty")}
							</p>
						</div>
					)}
				</div>
			</div>
		</div>
	);
}

export default isAuth(ChecklistPage);
