"use client";

import { handleError } from "@/api/handleError";
import { changeData, checklistsQuery } from "@/api/queries";
import { deleteChecklist } from "@/api/services/checklistService";
import PageContainer from "@/app/components/common/PageContainer";
import PageStatus from "@/app/components/common/PageStatus";
import PageTitle from "@/app/components/common/PageTitle";
import { Card, CardContent } from "@/app/components/ui/card";
import CreateChecklist from "@/app/list/components/CreateChecklist";
import { useConfirm } from "@/context/ConfirmProvider";
import type { ErrorKey } from "@/i18n/errors";
import { useAuth } from "@/utils/auth/useAuth";
import withAuth from "@/utils/auth/withAuth";
import { latestFirst } from "@/utils/checklists";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import ChecklistCard from "./components/ChecklistCard";

const ChecklistsPage = () => {
	const t = useTranslations("lists");
	const tTitles = useTranslations("common.titles");
	const confirm = useConfirm();
	const tConfirm = useTranslations("common.confirm");
	const { user } = useAuth();
	const queryClient = useQueryClient();
	const query = checklistsQuery(user?.flat_id);
	const { data, isLoading, error } = useQuery(query);
	const checklists = latestFirst(data ?? []);
	// A failed action takes the place of the page, like a failed load.
	const [actionError, setActionError] = useState<ErrorKey | null>(null);

	/* ----- DELETE a checklist ----- */
	const handleDeleteChecklist = async (idToDelete: number) => {
		if (
			!(await confirm({
				title: t("overview.deleteConfirm.title"),
				text: t("overview.deleteConfirm.text"),
				action: tConfirm("delete"),
			}))
		) {
			return;
		}
		try {
			await deleteChecklist(idToDelete);
			changeData(queryClient, query, (current) =>
				current.filter((checklist) => checklist.id !== idToDelete),
			);
		} catch (error) {
			setActionError(handleError(error));
		}
	};

	/* ----- Render Loading or Error State ----- */
	if (!data || actionError) {
		return <PageStatus isLoading={isLoading} error={error ?? actionError} />;
	}

	/* ----- Render when everything is cooooool ----- */
	return (
		<PageContainer>
			<PageTitle hidden>{tTitles("lists")}</PageTitle>
			<PageStatus error={error} />
			<div className="flex flex-wrap justify-center gap-3 sm:gap-8">
				<div className="md:w-full">
					<Card className="flex max-w-sm md:m-auto sm:h-full min-w-80">
						<CardContent className="flex justify-between items-center p-3 w-full">
							<p className="font-bold">{t("overview.create")}</p>
							<CreateChecklist />
						</CardContent>
					</Card>
				</div>
				{checklists.length > 0 ? (
					checklists.map((checklist) => (
						<ChecklistCard
							key={checklist.id}
							checklist={checklist}
							onDelete={() => handleDeleteChecklist(checklist.id)}
						/>
					))
				) : (
					<div className="flex flex-col items-center justify-center w-full mt-10">
						<p className="text-lg font-semibold text-hint">
							{t("overview.empty")}
						</p>
					</div>
				)}
			</div>
		</PageContainer>
	);
};

export default withAuth(ChecklistsPage);
