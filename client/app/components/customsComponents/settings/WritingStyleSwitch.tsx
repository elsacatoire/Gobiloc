"use client";

import { handleError } from "@/api/handleError";
import { savePreferences } from "@/api/services/userService";
import { useWritingStyle } from "@/i18n/I18nProvider";
import {
	type WritingStyle,
	hasInclusiveVariant,
	writingStyles,
} from "@/i18n/config";
import type { ErrorKey } from "@/i18n/errors";
import { writeWritingStyleCookie } from "@/i18n/preferences";
import { useAuth } from "@/utils/auth/useAuth";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

type WritingStyleSwitchProps = {
	className?: string;
	// Called with the writing style the user chose (the registration form
	// keeps it for the new account).
	onChosen?: (writingStyle: WritingStyle) => void;
};

// Lets the user choose the writing style of the interface, standard or
// inclusive. The choice is kept in a cookie, which the server reads to render
// the pages, and in the account of a logged-in user, who finds it on their
// other devices. Nothing is shown for a language that has no inclusive variant.
export const WritingStyleSwitch = ({
	className = "",
	onChosen,
}: WritingStyleSwitchProps) => {
	const t = useTranslations("common.writing");
	const locale = useLocale();
	const writingStyle = useWritingStyle();
	const router = useRouter();
	const id = useId();
	const tErrors = useTranslations("errors");
	const { user } = useAuth();
	const [error, setError] = useState<ErrorKey | null>(null);

	if (!hasInclusiveVariant(locale)) {
		return null;
	}

	const changeWritingStyle = (next: WritingStyle) => {
		writeWritingStyleCookie(next);
		// Asks the server for the page again, in the new writing style.
		router.refresh();
		onChosen?.(next);
		setError(null);
		if (user) {
			// The cookie already applies: a failed save does not undo the switch.
			savePreferences(user.user_id, { writing_style: next }).catch((e) =>
				setError(handleError(e)),
			);
		}
	};

	return (
		<div className={`flex flex-wrap items-center gap-2 ${className}`}>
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
			{error && (
				<p className="w-full text-center text-sm text-red-500" role="alert">
					{tErrors(error)}
				</p>
			)}
		</div>
	);
};
