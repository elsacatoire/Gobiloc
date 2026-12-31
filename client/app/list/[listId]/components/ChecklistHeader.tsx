"use client";

import InlineEdit from "@/app/components/common/InlineEdit";
import PageTitle from "@/app/components/common/PageTitle";
import { Button } from "@/app/components/ui/button";
import { Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

// The API refuses a longer name.
const NAME_MAX_LENGTH = 50;

type ChecklistHeaderProps = {
	name: string;
	category: string;
	onRename: (name: string) => Promise<void>;
};

const ChecklistHeader = ({
	name,
	category,
	onRename,
}: ChecklistHeaderProps) => {
	const t = useTranslations("lists.header");
	const [isEditing, setIsEditing] = useState(false);
	if (isEditing) {
		return (
			<InlineEdit
				label={t("nameLabel")}
				value={name}
				maxLength={NAME_MAX_LENGTH}
				onSave={onRename}
				onClose={() => setIsEditing(false)}
			/>
		);
	}
	return (
		<div className="flex flex-col gap-1">
			<div className="flex items-center">
				<PageTitle>{name}</PageTitle>
				<Button
					variant="ghost"
					aria-label={t("renameLabel")}
					onClick={() => setIsEditing(true)}
				>
					<Pencil className="h-5 w-5 text-primary" />
				</Button>
			</div>
			<p className="text-sm text-hint">{t("category", { category })}</p>
		</div>
	);
};

export default ChecklistHeader;
