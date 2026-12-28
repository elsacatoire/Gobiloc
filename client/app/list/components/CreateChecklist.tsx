"use client";

import { changeData, checklistsQuery } from "@/api/queries";
import { AppDialogContent } from "@/app/components/customsComponents/common/AppDialogContent";
import { Button } from "@/app/components/ui/button";
import {
	Dialog,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/app/components/ui/dialog";
import type { ChecklistType } from "@/types/ChecklistType";
import { useAuth } from "@/utils/auth/useAuth";
import { useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { ChecklistForm } from "./ListForm";

export const CreateList: React.FC = () => {
	const t = useTranslations("lists");
	const router = useRouter();
	const queryClient = useQueryClient();
	const { user } = useAuth();
	const handleSuccess = (created: ChecklistType) => {
		// Its page shows it without asking the API again.
		changeData(queryClient, checklistsQuery(user?.flat_id), (current) => [
			...current,
			created,
		]);
		router.push(`/list/${created.id}`);
	};

	return (
		<Dialog>
			<DialogTrigger asChild>
				<span>
					<Button size="icon" aria-label={t("createDialog.openLabel")}>
						<Plus className="h-5 w-5" />
					</Button>
				</span>
			</DialogTrigger>
			<AppDialogContent className="sm:max-w-[425px]">
				<DialogHeader>
					<DialogTitle>{t("createDialog.title")}</DialogTitle>
				</DialogHeader>
				<ChecklistForm onSuccess={handleSuccess} />
			</AppDialogContent>
		</Dialog>
	);
};
