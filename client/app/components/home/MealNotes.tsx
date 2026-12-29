"use client";

import type { FlatmateType } from "@/types/FlatType";
import { allergens, diets } from "@/types/UserType";
import { useFormatter, useTranslations } from "next-intl";
import { useId } from "react";

type MealNotesProps = {
	flatmates: FlatmateType[];
};

// The diets and the food allergies of the flat in one place, to plan a meal.
// Only what the flatmates share: the API leaves out what they hide, and the
// text says that something may be missing. Nothing is shown when nobody has
// anything to say.
const MealNotes = ({ flatmates }: MealNotesProps) => {
	const t = useTranslations("home.meals");
	const tDiet = useTranslations("profile.details.diet");
	const tAllergen = useTranslations("profile.allergen");
	const format = useFormatter();
	const id = useId();

	const line = (
		label: string,
		concerns: (flatmate: FlatmateType) => boolean,
	) => {
		const names = flatmates.filter(concerns).map((mate) => mate.username);
		return names.length > 0
			? [t("line", { label, names: format.list(names) })]
			: [];
	};
	// Someone who eats everything changes nothing to a meal.
	const dietLines = diets
		.filter((diet) => diet !== "omnivore")
		.flatMap((diet) => line(tDiet(diet), (mate) => mate.diet === diet));
	const allergyLines = allergens.flatMap((allergen) =>
		line(tAllergen(allergen), (mate) =>
			Boolean(mate.allergens?.includes(allergen)),
		),
	);

	const group = (name: string, title: string, lines: string[]) =>
		lines.length > 0 && (
			<div>
				<h3 id={`${id}-${name}`} className="font-semibold">
					{title}
				</h3>
				<ul aria-labelledby={`${id}-${name}`}>
					{lines.map((text) => (
						<li key={text}>{text}</li>
					))}
				</ul>
			</div>
		);

	if (dietLines.length + allergyLines.length === 0) return null;
	return (
		<section
			aria-labelledby={id}
			className="mx-4 mt-4 flex flex-col gap-2 border-t border-slate-200 pt-4 text-sm"
		>
			<h2 id={id} className="text-base font-bold">
				{t("title")}
			</h2>
			{group("allergies", t("allergies"), allergyLines)}
			{group("diets", t("diets"), dietLines)}
			<p className="text-muted-foreground">{t("hint")}</p>
		</section>
	);
};

export default MealNotes;
