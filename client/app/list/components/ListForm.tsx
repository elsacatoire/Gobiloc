"use client";

import { createChecklist } from "@/api/services/checklistService";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { Label } from "@/app/components/ui/label";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/app/components/ui/select";
import {
	ChecklistCategory,
	getCategoryId,
	getCategoryName,
} from "@/app/enums/ChecklistCategoryEnum";
import { useState } from "react";
import type { FormEvent } from "react";

type ChecklistFormProps = {
	flatShareId: number;
	onSuccess: (checklistId: number) => void;
};

export const ChecklistForm: React.FC<ChecklistFormProps> = ({
	flatShareId,
	onSuccess,
}) => {
	const [category, setCategory] = useState<string | null>(null);
	const [name, setName] = useState("");
	const [error, setError] = useState<string | null>(null);

	const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) =>
		setName(e.target.value);
	const handleCategoryChange = (value: string) =>
		setCategory(getCategoryId(value as ChecklistCategory));

	const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		setError(null);
		try {
			const newChecklist = {
				flat_share: flatShareId,
				name,
				category,
			};
			const response = await createChecklist(newChecklist);
			onSuccess(response.id);
		} catch (error) {
			setError("Erreur lors de la création de la liste.");
		}
	};

	return (
		<form onSubmit={handleSubmit}>
			<div className="flex flex-col gap-4 py-4">
				<div className="flex items-center gap-4">
					<Label htmlFor="checklist-type" className="text-right">
						Type
					</Label>
					<Select onValueChange={handleCategoryChange}>
						<SelectTrigger id="checklist-type">
							<SelectValue
								placeholder={
									category
										? getCategoryName(Number(category))
										: "Choisir un type"
								}
							/>
						</SelectTrigger>
						<SelectContent>
							<SelectGroup>
								{Object.values(ChecklistCategory).map((category) => (
									<SelectItem
										key={category}
										value={category}
										className="text-slate-900"
									>
										{category.charAt(0).toUpperCase() + category.slice(1)}
									</SelectItem>
								))}
							</SelectGroup>
						</SelectContent>
					</Select>
				</div>

				<div className="flex items-center gap-4">
					<Label htmlFor="checklist-title" className="text-right">
						Titre
					</Label>
					<Input
						id="checklist-title"
						className="col-span-3"
						value={name}
						onChange={handleNameChange}
					/>
				</div>

				{error && (
					<p className="text-red-500" role="alert">
						{error}
					</p>
				)}
			</div>
			<div className="flex justify-end">
				<Button type="submit">Créer la liste</Button>
			</div>
		</form>
	);
};
