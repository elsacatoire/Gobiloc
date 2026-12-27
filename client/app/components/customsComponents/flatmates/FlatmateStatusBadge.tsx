"use client";

import type { FlatmateType } from "@/types/FlatType";
import { formatDate } from "@/utils/formatDate";
import { BellOff, Luggage } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

type FlatmateStatusBadgeProps = {
	flatmate: FlatmateType;
	// Also says until when the flatmate is away, where there is room for it.
	withDate?: boolean;
};

// A discreet badge for a flatmate who asks not to be disturbed or is away.
// Nothing for a flatmate with no status.
const FlatmateStatusBadge = ({
	flatmate,
	withDate = false,
}: FlatmateStatusBadgeProps) => {
	const t = useTranslations("profile.flatmate.status");
	const locale = useLocale();
	const { status, away_until } = flatmate;

	if (!status) {
		return null;
	}

	const Icon = status === "away" ? Luggage : BellOff;
	const text =
		status === "away" && withDate && away_until
			? // Midnight here, not in UTC: the day the flatmate wrote.
				t("awayUntil", { date: formatDate(`${away_until}T00:00`, locale) })
			: t(status);

	return (
		<span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 text-xs font-normal text-slate-700 no-underline">
			<Icon aria-hidden="true" className="h-3 w-3" />
			{text}
		</span>
	);
};

export default FlatmateStatusBadge;
