"use client";

import { handleError } from "@/api/handleError";
import { savePreferences } from "@/api/services/userService";
import { type Locale, localeNames, locales } from "@/i18n/config";
import type { ErrorKey } from "@/i18n/errors";
import { writeLocaleCookie } from "@/i18n/preferences";
import { useAuth } from "@/utils/auth/useAuth";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

type LanguageSwitchProps = {
	className?: string;
	// Called with the language the user chose (the registration form keeps it
	// for the new account).
	onChosen?: (locale: Locale) => void;
};

// Lets the user choose the language of the interface. The choice is kept in a
// cookie, which the server reads to render the pages, and in the account of a
// logged-in user, who finds it on their other devices.
export const LanguageSwitch = ({
	className = "",
	onChosen,
}: LanguageSwitchProps) => {
	const t = useTranslations("common.language");
	const locale = useLocale();
	const router = useRouter();
	const id = useId();
	const tErrors = useTranslations("errors");
	const { user } = useAuth();
	const [error, setError] = useState<ErrorKey | null>(null);

	const changeLocale = (next: Locale) => {
		writeLocaleCookie(next);
		// Asks the server for the page again, in the new language.
		router.refresh();
		onChosen?.(next);
		setError(null);
		if (user) {
			// The cookie already applies: a failed save does not undo the switch.
			savePreferences(user.user_id, { language: next }).catch((e) =>
				setError(handleError(e)),
			);
		}
	};

	return (
		<div className={`flex flex-wrap items-center gap-2 ${className}`}>
			<label htmlFor={id}>{t("label")}</label>
			<select
				id={id}
				value={locale}
				onChange={(event) => changeLocale(event.target.value as Locale)}
				className="rounded border border-slate-500 bg-white px-2 py-1 text-gray-800"
			>
				{locales.map((value) => (
					// Each language is named in itself, and marked as such.
					<option key={value} value={value} lang={value}>
						{localeNames[value]}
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
