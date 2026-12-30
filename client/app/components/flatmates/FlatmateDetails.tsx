"use client";

import Badge from "@/app/components/common/Badge";
import type { FlatmateType } from "@/types/FlatType";
import { useTranslations } from "next-intl";
import { useId } from "react";

type FlatmateDetailsProps = {
	flatmate: FlatmateType;
	className?: string;
};

// What a flatmate shares about themself: pronouns, gender, diet, food
// allergies. Only the items the API sent, so neither the empty ones nor the
// hidden ones.
const FlatmateDetails = ({
	flatmate,
	className = "",
}: FlatmateDetailsProps) => {
	const t = useTranslations("profile.flatmate");
	const tAllergen = useTranslations("profile.allergen");
	const id = useId();
	const { pronouns, gender, diet } = flatmate;
	const allergens = flatmate.allergens ?? [];

	if (!pronouns && !gender && !diet && allergens.length === 0) {
		return <p className={className}>{t("empty")}</p>;
	}

	return (
		<ul className={`flex flex-col gap-1 ${className}`}>
			{pronouns && <li>{t("pronouns", { pronouns })}</li>}
			{gender && <li>{t("gender", { gender })}</li>}
			{diet && <li>{t(`diet.${diet}`)}</li>}
			{allergens.length > 0 && (
				<li>
					<p id={`${id}-allergens`}>{t("allergensTitle")}</p>
					<ul
						aria-labelledby={`${id}-allergens`}
						className="mt-1 flex flex-wrap gap-1"
					>
						{allergens.map((allergen) => (
							<li key={allergen}>
								<Badge look="brand">{tAllergen(allergen)}</Badge>
							</li>
						))}
					</ul>
				</li>
			)}
		</ul>
	);
};

export default FlatmateDetails;
