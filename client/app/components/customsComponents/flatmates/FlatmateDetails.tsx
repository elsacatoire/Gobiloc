"use client";

import type { FlatmateType } from "@/types/FlatType";
import { useTranslations } from "next-intl";

type FlatmateDetailsProps = {
	flatmate: FlatmateType;
	className?: string;
};

// What a flatmate shares about themself: pronouns, gender, diet. Only the
// items the API sent, so neither the empty ones nor the hidden ones.
const FlatmateDetails = ({
	flatmate,
	className = "",
}: FlatmateDetailsProps) => {
	const t = useTranslations("profile.flatmate");
	const { pronouns, gender, diet } = flatmate;

	if (!pronouns && !gender && !diet) {
		return <p className={className}>{t("empty")}</p>;
	}

	return (
		<ul className={`flex flex-col gap-1 ${className}`}>
			{pronouns && <li>{t("pronouns", { pronouns })}</li>}
			{gender && <li>{t("gender", { gender })}</li>}
			{diet && <li>{t(`diet.${diet}`)}</li>}
		</ul>
	);
};

export default FlatmateDetails;
