"use client";

import { useWritingStyle } from "@/i18n/I18nProvider";
import {
	WRITING_COOKIE,
	type WritingStyle,
	hasInclusiveVariant,
	writingStyles,
} from "@/i18n/config";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useId } from "react";

const ONE_YEAR = 60 * 60 * 24 * 365;

type WritingStyleSwitchProps = {
	className?: string;
};

// Lets the user choose the writing style of the interface, standard or
// inclusive. The choice is kept in a cookie, which the server reads to render
// the pages. Nothing is shown for a language that has no inclusive variant.
export const WritingStyleSwitch = ({
	className = "",
}: WritingStyleSwitchProps) => {
	const t = useTranslations("common.writing");
	const locale = useLocale();
	const writingStyle = useWritingStyle();
	const router = useRouter();
	const id = useId();

	if (!hasInclusiveVariant(locale)) {
		return null;
	}

	const changeWritingStyle = (next: WritingStyle) => {
		document.cookie = `${WRITING_COOKIE}=${next}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
		// Asks the server for the page again, in the new writing style.
		router.refresh();
	};

	return (
		<div className={`flex items-center gap-2 ${className}`}>
			<label htmlFor={id}>{t("label")}</label>
			<select
				id={id}
				value={writingStyle}
				onChange={(event) =>
					changeWritingStyle(event.target.value as WritingStyle)
				}
				className="rounded border border-slate-500 bg-white px-2 py-1 text-gray-800"
			>
				{writingStyles.map((value) => (
					<option key={value} value={value}>
						{t(value)}
					</option>
				))}
			</select>
		</div>
	);
};
